---
title: "TOTP 双因子认证开发笔记 — RFC 6238 算法推导与两步登录"
slug: "totp-shuang-yin-zi-ren-zheng-kai-fa-shou-ji"
date: 2026-12-17
updated: 2026-12-17
category: "开发日志"
section: "开发日志"
description: "管理面双因子的完整链路：RFC 6238 的 HMAC-SHA1 动态截断逐步推导，otpauth 扫码格式，注册从登录内强制注册到已认证会话内注册的设计翻转，防重放水位与恒时比较，Duration 纳秒陷阱等实测坑。"
---
## 一、目标回顾（Goal）

运维平台的管理面（应用商店、文档库、网络监控、设备日志）每一个页面都是管理动作，光有密码不够。给登录加第二因子的目标：

- **兼容标准验证器**：Microsoft Authenticator 等主流 TOTP App 扫码即用，不自己造 App
- **注册流程不能有逻辑漏洞**：第一版设计上线前被推翻了，这段演进值得记（见第三节）
- **防爆破、防重放**：6 位验证码空间小，必须在参数上限住攻击面
- **自研不引库**：算法本身百来行，标准就一页纸，自己实现反而可控

## 二、算法推导：从 HOTP 到 TOTP

TOTP（RFC 6238）是 HOTP（RFC 4226）的时间版。HOTP 的公式：

```
HOTP(K, C) = truncate(HMAC-SHA1(K, C)) mod 10^d
```

C 是事件计数器；TOTP 把 C 换成时间步长：

```
T = floor(unix_seconds / 30)
TOTP(K, T) = truncate(HMAC-SHA1(K, T 的 8 字节大端)) mod 10^6
```

`truncate`（动态截断）是算法的灵魂：

1. 取 HMAC 输出（20 字节）的**最后一个字节的低 4 位**作为偏移量 offset
2. 从 offset 位置起取 4 字节，按大端组整数
3. 去掉最高位符号位（`& 0x7fffffff`）
4. 对 10^6 取模得 6 位验证码

偏移量由 HMAC 输出本身决定，等效于把截取位置变成伪随机的——这就是"动态"的含义。完整推导一遍后，实现只是照着写：

```go
const (
	totpPeriod = 30 * time.Second // RFC 6238 惯例步长，验证器默认
	totpDigits = 6                // 验证器默认位数
	totpWindow = 1                // ±1 步时钟漂移容忍（±30s）
)

// codeAt 计算某时刻的 6 位验证码（标准 RFC 6238，SHA1）。
func codeAt(secret []byte, t time.Time) int {
	counter := uint64(t.Unix()) / uint64(totpPeriod.Seconds())
	buf := make([]byte, 8)
	binary.BigEndian.PutUint64(buf, counter)
	mac := hmac.New(sha1.New, secret)
	mac.Write(buf)
	sum := mac.Sum(nil)
	offset := sum[len(sum)-1] & 0x0f
	code := (binary.BigEndian.Uint32(sum[offset:offset+4]) & 0x7fffffff) % 1000000
	return code
}
```

验证窗口取 ±1 步：手机时间与服务器差 30 秒内都能过，再宽就是给重放留口子。

## 三、注册与登录：一次重要的设计翻转

第一版设计是**登录流程内强制注册**：首次登录密码通过后直接引导绑验证器。上线前复盘时被推翻了——

> 偷到密码的人，同样可以在"强制注册"环节绑上自己的验证器，等于把钥匙插门上。

重构后的两步设计：

**注册**（已认证会话内进行）：

- 已登录用户在设置页请求 setup，服务端生成 20 字节随机密钥，按 base32 无填充编码（32 字符，验证器手动录入的惯例长度）
- 下发 `otpauth://totp/hip-server:用户名?secret=...&issuer=hip-server` 格式串，前端转二维码扫码
- 用户输码 enroll 校验通过后才落库启用——确保绑定的是一个能正确出码的验证器
- 注册草稿 10 分钟 TTL，超时重来

**登录**（两步跳转）：

1. 密码校验通过 → 发放 pending 中转 token（5 分钟 TTL），不建正式会话
2. 用户提交 6 位验证码 → 校验通过才发正式会话 cookie
3. 单 token 验证码尝试上限 5 次，防爆破；未启用双因子的账户第二步直接跳过

这样"绑验证器"这个动作本身受完整会话保护，攻击者拿到密码也进不去设置页。

## 四、防重放与恒时比较

两个安全细节必须做对：

**防重放水位**：验证码 30 秒一换，但窗口内有 ±1 共 3 个有效码。服务端记录"上次验证成功的步长"，同一（或更早）步长的验证码不得再次通过——一个码只能用一次。

```go
// 防重放：上次成功步长之后的时间步才有效。
if usedAt := user.TOTPUsedAt; usedAt >= counter {
	return errors.New("验证码已使用，请等待下一个")
}
```

**恒时比较**：验证码比对用 `crypto/subtle.ConstantTimeCompare`，避免逐字节比较的时序侧信道。配合 5 次尝试上限与 pending 过期，6 位码的爆破面被压到可接受范围。

密钥校验里另有一处 `subtle.ConstantTimeCompare` 用于注册时防时序探测，敏感比较一律不写 `==`。

## 五、踩坑清单

| 坑 | 处理 |
|-|-|
| Duration 纳秒陷阱 | `time.Unix()` 秒级时间戳直接做 counter，别拿 `time.Since(...)` 的 Duration（纳秒）参与除法——步长算错就是永远验不过 |
| base32 填充 | 标准验证器手动录入要无填充 32 字符，`base32.StdEncoding.WithPadding(base32.NoPadding)` |
| 窗口过大 | 想当然把窗口开到 ±5，等于 5 分钟内任意一个旧码都能重放，±1 是安全与体验的平衡点 |
| otpauth 参数顺序 | 部分验证器对 label 与 query 参数顺序敏感，按标准格式拼、扫码实测过再上线 |
| 验证码类型 | 移动端复制粘贴带空格，服务端 `strings.TrimSpace` 后再校验 |

## 六、结果陈述（Result）

| 目标 | 完成情况 | 说明 |
|-|-|-|
| RFC 6238 标准实现 | ✅ | SHA1/6 位/30 秒，主流验证器扫码即用 |
| 注册流程重构 | ✅ | 从登录内强制注册改为已认证会话内注册 |
| 两步登录 | ✅ | pending token 5 分钟 TTL，密码与验证码解耦 |
| 防爆破 | ✅ | 单 token 5 次尝试上限 + 过期机制 |
| 防重放 | ✅ | 成功步长水位，一码一用 |
| 恒时比较 | ✅ | 全部敏感比较走 crypto/subtle |

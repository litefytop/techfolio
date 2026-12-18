---
title: "SNMP 网络监控开发笔记 — SNMPv3 只读采集与 Q-BRIDGE VLAN 识别"
slug: "snmp-wang-luo-jian-kong-kai-fa-shou-ji"
date: 2026-12-17
updated: 2026-12-17
category: "开发日志"
section: "开发日志"
description: "内网运维平台的网络监控域：用 SNMPv3 AuthPriv 只读采集多厂商交换机与出口网关，MIB-II 接口表算速率，Q-BRIDGE 位图自动识别 TRUNK/ACCESS 与 VLAN，ARP 推导移除的反面教训等踩坑记录。"
---
## 一、目标回顾（Goal）

机房等保改造的配套需求：内网的接入/汇聚交换机与出口网关要纳管——不看就不知道哪些口在用、跑多大数据量、配了什么 VLAN。靠人工登设备敲命令行维护台账，改一次口就要更新一次，迟早失真。

给网络监控域定的目标：

- **只读采集**：只取数据，绝不下发配置（SNMP Set 一律不用），误操作风险归零
- **多厂商兼容**：接入层锐捷、汇聚层华为、出口网关各有各的脾气，一套采集器全吞下
- **链路模式与 VLAN 自动识别**：端口是 TRUNK 还是 ACCESS、放行了哪些 VLAN，从标准 MIB 推导出来，人工台账只做覆盖
- **凭据不进代码**：认证/加密口令走环境变量，设备清单（无口令）走配置文件
- **常驻轮询**：30~60 秒一轮可配，错峰起步，单设备故障不影响其他设备

## 二、协议选型：为什么是 SNMPv3（AuthPriv）

SNMP 有三个版本，选型几乎是送分题：

| 版本 | 问题 |
|-|-|
| v1 / v2c | community 明文传输，抓包即得读写口令，等保过不去 |
| v3 noAuthNoPriv / authNoPriv | 认证了但流量明文，内网嗅探可见数据 |
| v3 **AuthPriv** | 认证 + 加密，唯一过关的选择 |

SNMPv3 的 USM（用户安全模型）里每台设备要配四个东西：认证协议（MD5/SHA）、认证口令、加密协议（DES/AES）、加密口令。坑在于**多厂商对算法支持不一**：有的老设备只认 MD5/DES，新设备支持 SHA/AES——所以认证与加密协议按设备存表配置，不搞全局统一。

库选了 gosnmp：v3 USM 支持完整、社区活跃，`gosnmp.NewGoSNMP()` 建连后 `Get`/`Walk` 接口都顺手。

## 三、采集清单：用到的 OID 与 MIB

OID 常量在文件顶部集中定义，采集范围一目了然、便于审计：

```go
// SNMP 标准 OID（只读采集）。
const (
	oidSysDescr    = "1.3.6.1.2.1.1.1.0" // 系统描述
	oidSysName     = "1.3.6.1.2.1.1.5.0" // 主机名
	oidSysUpTime   = "1.3.6.1.2.1.1.3.0" // 开机时长（百分之一秒）
	oidIfName      = "1.3.6.1.2.1.31.1.1.1.1" // IF-MIB ifName
	oidIfOper      = "1.3.6.1.2.1.2.2.1.8"    // ifOperStatus up/down
	oidIfHighSpeed = "1.3.6.1.2.1.31.1.1.1.15" // ifHighSpeed（Mbps）
	oidIfSpeed     = "1.3.6.1.2.1.2.2.1.5"     // ifSpeed（bps，旧）
	oidIfHCIn      = "1.3.6.1.2.1.31.1.1.1.6"  // ifHCInOctets（64 位）
	oidIfHCOut     = "1.3.6.1.2.1.31.1.1.1.10" // ifHCOutOctets（64 位）

	// Q-BRIDGE MIB（RFC 4363）：链路模式自动识别的数据源
	oidDot1qPvid       = "1.3.6.1.2.1.17.7.1.4.5.1.1" // 端口 PVID（索引 ifIndex）
	oidDot1qVlanEgress = "1.3.6.1.2.1.17.7.1.4.3.1.2" // 当前成员位图（Hex-STRING）
)
```

两个细节值得记：

- 收发字节的 32 位版（ifInOctets）在千兆口几十秒就回绕一圈，必须用 HC 的 64 位版
- 端口速率取 `ifHighSpeed`（Mbps）优先，`ifSpeed` 兜底——后者是 bps 的 Gauge32，万兆口会溢出

## 四、一轮采集的实现（Get + Walk）

一轮采集分两段：

```go
// 一轮采集：先 Get 系统信息（三个叶子 OID 一次取回），
// 再 Walk 接口表各列（列遍历比逐口 Get 快得多）。
func (c *Collector) pollDevice(dev Device) (*Snapshot, error) {
	g := c.newGoSNMP(dev) // v3 AuthPriv 参数从设备配置+环境变量拼
	if err := g.Connect(); err != nil {
		return nil, err
	}
	defer g.Conn.Close()

	// 系统信息：单次 Get
	pkt, err := g.Get([]string{oidSysDescr, oidSysName, oidSysUpTime})
	// ...

	// 接口表：逐列 Walk，按 ifIndex 聚成端口
	ifNames := walkColumn(g, oidIfName)
	ifOpers := walkColumn(g, oidIfOper)
	// ...
}
```

列遍历（`BulkWalkAll`）比对每个 ifIndex 逐个 Get 快一个数量级，48 口交换机一轮毫秒级完成。`include`/`exclude` 规则在配置里按端口名过滤——管理口、堆叠口不想看的直接排除。

超时策略：`Timeout` 设短（秒级）、重试 1 次，保证单设备最坏耗时可控，不拖累轮询周期。

## 五、速率计算：Counter64 差值法

Counter 是累计值，速率靠两次采样差值：

```
bps = (curOctets - prevOctets) * 8 / dt_seconds
```

实现要点：

- **首样本不出速率**：没有上一次采样，第一轮端口速率留空，不造数据
- **时间戳用采集时刻**：轮询间隔偶有抖动，dt 用实际间隔而非配置值
- **dt 异常防护**：进程重启后首样本、时钟跳变导致 dt 为 0 或负数时，速率归零而不是算出天文数字
- **64 位 Counter 不考虑回绕**：64 位在可见的轮询周期内回绕不了；但进程重启丢上一样本是常态，直接按"无上一次"处理

## 六、Q-BRIDGE：链路模式与 VLAN 自动识别

这是整个域里最有意思的部分。TRUNK/ACCESS 的判定完全从 Q-BRIDGE MIB（RFC 4363）推导：

- **dot1qPvidTable**：每个端口一行，PVID（Gauge32）即 ACCESS 口的-native VLAN
- **dot1qVlanCurrentTable 的 egress 列**：每个 VLAN 一行，成员端口用 Hex-STRING 位图承载——TRUNK 口会出现在多个 VLAN 的成员列表里

判定逻辑收敛成一个纯函数，方便单测：

```go
// classify 判定链路模式：出现在多于一个 VLAN 的成员位图 → TRUNK，
// 只在 PVID 所在 VLAN → ACCESS。
func classify(pvid uint32, memberOf map[uint32]bool) string {
	if len(memberOf) > 1 {
		return "trunk"
	}
	return "access"
}
```

位图解码——比特 n 对应 ifIndex n，首字节最高位是 bit 1，这个位序是实机抓包交叉验证出来的：

```go
// bitmapIfIndexes 解码 VLAN 成员位图。
func bitmapIfIndexes(bmp []byte) []int {
	out := make([]int, 0, 8)
	for byteIdx, b := range bmp {
		for bit := 0; bit < 8; bit++ {
			if b&(0x80>>bit) != 0 {
				out = append(out, byteIdx*8+bit+1)
			}
		}
	}
	return out
}
```

厂商兼容的两个坑：

- **行索引形态不一**：dot1qVlanCurrentTable 的行索引带 TimeMark 前缀的厂商有、没有的也有，取最后一段数字兜住两种形态
- **支持度差异**：实测锐捷 RG-NBS3200 支持 Q-BRIDGE、但 dot1qVlanStaticTable 不支持；出口路由器两项都不支持——不支持时自动值留空，不影响其余采集，人工台账补上

采集快照与人工台账分离：SNMP 自动识别的值打底，人工登记的覆盖展示并留变更时间线，两边互不覆盖。

## 七、常驻轮询：错峰、隔离与凭据分离

Poller 常驻后台，设计三条铁律：

- **错峰起步**：每设备独立 goroutine，启动时间各加一个随机 offset，避免同一秒把多台设备的 CPU 同时打满
- **故障隔离**：单台设备采集失败只标记自身离线（`last_ok`/`last_try`/`error` 三个字段暴露给前端），绝不影响其他设备
- **凭据分离**：认证/加密口令只从 `SNMP_*` 环境变量读取，设备清单 JSON 不含任何口令——配置文件可以进版本库，凭据跟着部署环境走

轮询间隔默认 45 秒，配置限制在 30~60 秒区间（需求就是 30~60 秒一轮，更快没意义还扰民）。

## 八、踩坑清单

| 坑 | 处理 |
|-|-|
| ARP/FDB 推导在线 IP | 1.73.0 短暂上线后 1.74.0 移除：锐捷 NBS 每台交换机 ARP 只有本机 SVI 子网约 6 条，跨网段学不到，推导覆盖面太窄、用户判定不准确——勿再引入 |
| 32 位计数器回绕 | 千兆口几十秒绕一圈，一律用 HC64 |
| Hex-STRING 位图位序 | 首字节最高位是 bit 1，抓包交叉验证 |
| 行索引 TimeMark | 各厂商携带形式不一，取最后一段数字兜底 |
| dot1qVlanStaticTable | 锐捷 NBS 不支持，改用 dot1qVlanCurrentTable |
| 路由器无 Q-BRIDGE | 自动值留空不影响其余采集 |

## 九、结果陈述（Result）

| 目标 | 完成情况 | 说明 |
|-|-|-|
| SNMPv3 AuthPriv 只读采集 | ✅ | 认证/加密算法按设备存表，多厂商全覆盖 |
| MIB-II 接口表采集 | ✅ | 端口状态、速率、64 位流量统计 |
| 速率计算 | ✅ | Counter64 差值法，首样本与异常 dt 防护 |
| 链路模式与 VLAN 识别 | ✅ | Q-BRIDGE 推导，不支持时人工台账兜底 |
| 常驻轮询 | ✅ | 45s 默认，错峰起步，单机故障隔离 |
| 凭据管理 | ✅ | 口令走环境变量，清单无口令可入库 |

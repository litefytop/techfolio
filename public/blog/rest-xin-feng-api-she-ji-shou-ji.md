---
title: "REST 信封 API 设计笔记 — 统一响应、会话与文件上传"
slug: "rest-xin-feng-api-she-ji-shou-ji"
date: 2026-12-17
updated: 2026-12-17
category: "开发日志"
section: "开发日志"
description: "运维平台前后端之间的 REST 约定：status/message/data 信封与前端一处解包，三个不裹信封的例外，cookie 会话与 apiGate 分层，multipart 上传与 Range 断点续传，go:embed 单二进制单端口部署。"
---
## 一、目标回顾（Goal）

运维平台的前端（React 单页）和后端（Go）之间要跑十几个域的接口：分发、应用商店、文档库、网络监控、设备日志、认证。自研 API 的目标三条：

- **一处解包**：响应容器统一，前端 fetch 封装只写一次，页面零样板
- **错误有统一去处**：任何接口的失败都能落到 toast 或行内提示，不各自为政
- **权限边界清晰**：哪些接口要登录、哪些公开，服务端一处收口

## 二、信封约定与前端解包

所有业务接口返回统一信封：

```json
{
  "status": "ok",
  "message": "",
  "data": { }
}
```

失败时 `status: "error"`，`message` 是可直接展示的人话，`data` 在出错时为空。约定很简单，关键是**双端都只写一次**：

服务端出包用一个函数：

```go
// ok / fail：全站唯一的两种出包方式。
func ok(w http.ResponseWriter, data any) { ... }
func fail(w http.ResponseWriter, code int, msg string) { ... }
```

前端解包同样一处：

```ts
// api.ts：fetch 封装 + 信封解包，错误统一抛 Error(message) 供页面 toast/行内展示。
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const body = await res.json();
  if (body.status !== "ok") throw new Error(body.message || `HTTP ${res.status}`);
  return body.data as T;
}
```

页面拿到的永远是 data，错误只需 `catch` 后展示 `error.message`——十几个域的页面没有任何样板代码。

接口契约本身也是文档：`GET /api/docs` 输出机器可读的全量路由契约（路径、方法、摘要），前端类型照着它对齐，交接给同事时不需要口头补充。

## 三、三个不裹信封的例外

信封不是教条，三类端点明确豁免：

1. **`GET /api/dist/latest`**：Tauri updater 客户端直接读这份 latest.json 更新清单，它只认原生 JSON 结构，裹了信封客户端就解析不了
2. **`/api/dist/file` 等文件流**：下载直出文件内容（`http.ServeContent`），不走 JSON
3. **前端静默探活**：登录页发的心跳式探测不弹错误提示，避免服务重启时页面被错误 toast 刷屏

豁免清单写在路由注册处，一眼可见、防止后人"好心"统一掉。

## 四、会话、鉴权门与公开端点

会话用 cookie：登录成功发 `HttpOnly` 会话 cookie，服务端内存/存储侧记录会话状态，TOTP 双因子启用后第二步验码通过才发正式会话。

服务端鉴权不散落在每个 handler 里，而是**包装收口**：

```go
// apiGate：需要会话的 handler 统一过这层门。
func (h *Handler) apiGate(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := h.sessionUser(r)
		if user == "" {
			fail(w, http.StatusUnauthorized, "未登录或会话已过期")
			return
		}
		r = r.WithContext(context.WithValue(r.Context(), userKey, user))
		next(w, r)
	}
}
```

公开端点白名单只有三个：登录、探活、`/api/dist/latest`。其余全部过门——权限边界在路由注册处一次成型，新增 handler 想漏都漏不掉。

## 五、上传、下载与断点续传

分发域和应用商店/文档库都有文件上传下载：

**上传**：`multipart/form-data`，服务端校验大小上限与扩展名白名单，文件名清洗后落盘、原文件名与字节数存库；目录树按类别组织，路径不做用户可控拼接。

**下载**：`http.ServeContent` 直出，天然支持 `Range` 请求——大安装包断点续传白拿；`latest.json` 清单里记录文件字节数与哈希签名，客户端下载后先校验再安装。

**路径安全**：下载路径参数必须过一道白名单校验，防目录穿越：

```go
// safeDistPath：拒绝绝对路径与 .. 穿越，只允许清单内相对路径。
func safeDistPath(p string) (string, bool) {
	if p == "" || strings.Contains(p, "..") || filepath.IsAbs(p) {
		return "", false
	}
	return p, true
}
```

## 六、go:embed：单二进制单端口

部署形态是整个设计收口的地方：前端构建产物（`dist/`）用 `go:embed` 打进二进制，API 与静态资源同端口托管：

- 静态资源：embed FS 托管，带缓存头
- SPA fallback：非 API 路径全部回退到 index.html，前端路由接管
- 部署 = 一个二进制 + 一个 systemd 服务，内网服务器不需要装 Node、不需要 nginx

这也是"三个不裹信封的例外"存在的根本原因：`latest.json` 和文件流都跑在同一端口上，它们不是给前端页面用的，自然不受前端信封约束。

## 七、踩坑清单

| 坑 | 处理 |
|-|-|
| updater 校验 Content-Type | latest.json 响应头必须 `application/json; charset=utf-8`，套信封或漏头都会让客户端拒绝更新 |
| Range 与缓存头冲突 | `Cache-Control: no-cache` 给 latest.json，安装包走强缓存 + 文件哈希校验，两头都稳 |
| multipart 大小限制 | `http.MaxBytesReader` 统一限流，超限返回信封错误而非断连 |
| 路径穿越 | 所有落盘/读盘路径过白名单函数，`..` 与绝对路径一律 400 |
| 会话过期体验 | 401 统一信封后，前端拦截器跳登录页，避免十几个页面各自处理过期 |

## 八、结果陈述（Result）

| 目标 | 完成情况 | 说明 |
|-|-|-|
| 统一信封 | ✅ | ok/fail 两种出包，前端一处解包 |
| 契约自描述 | ✅ | GET /api/docs 输出全量路由契约 |
| 权限收口 | ✅ | apiGate 包装 + 三端点公开白名单 |
| 上传下载 | ✅ | multipart 白名单校验，Range 断点续传 |
| 单二进制部署 | ✅ | go:embed 前端产物，单端口托管 |
| 双因子会话 | ✅ | TOTP 第二步验码后发正式会话 |

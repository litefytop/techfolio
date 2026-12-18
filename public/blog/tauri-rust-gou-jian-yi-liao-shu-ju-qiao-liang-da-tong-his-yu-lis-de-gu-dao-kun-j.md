---
title: "Tauri + Rust 构建医疗数据桥梁：打通 HIS 与 LIS 的孤岛困局"
slug: "tauri-rust-gou-jian-yi-liao-shu-ju-qiao-liang-da-tong-his-yu-lis-de-gu-dao-kun-j"
date: 2026-06-21
updated: 2026-06-22
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/NxhbwmwXmihDRDkyE1icVRVVnBf"
source_token: "HQJAdzZrVopmpSxFM6icUHkwnyg"
order: 0
description: "我院原有的 HIS（医院信息系统）承担挂号、开单、收费等核心业务流程，但检验科的数据管理长期依赖手工记录和独立仪器，信息化程度较低。"
---
## 一、背景

我院原有的 HIS（医院信息系统）承担挂号、开单、收费等核心业务流程，但检验科的数据管理长期依赖手工记录和独立仪器，信息化程度较低。我在负责搭建 LIS（实验室信息系统）的过程中，遇到的首要问题就是：**LIS 系统需要 HIS 中的患者信息和检验申请数据作为输入，而两者之间没有数据通道。**

HIS 由第三方服务商开发并托管，我方仅有使用权限，无服务器管理权限，无法在其上部署任何软件或修改配置。如何在不触碰 HIS 服务器的前提下，将 HIS 的数据自动导入 LIS，成了我必须解决的关键问题。

---

## 二、技术约束

在构思方案之前，我先梳理了必须面对的限制条件：

### 约束一：HIS 系统的封闭性

- 第三方托管，我方无服务器权限，无法安装任何软件或修改网络配置
- 采用 Cookie（JSESSIONID）维持登录会话
- 对请求头（特别是 Referer）有严格校验，拒绝非本域请求
- **登录接口使用特定旧版本的 SM2 国密算法加密**，该加密库仅有 JavaScript 版本可用，且与其他版本的 SM2 实现互不兼容——我尝试过新版本库和其他语言实现，均无法成功

### 约束二：硬件资源有限

我院是基层卫生院，财力有限，无法购置高性能服务器。即使在院内另架一台服务器对接 HIS，也需要额外安装 Node.js 或浏览器环境来执行 SM2 加密的 JS 代码，资源消耗较大，且增加了运维成本。

### 约束三：用户环境

LIS 系统的使用者是检验科医生，他们不具备技术背景。部署方式必须足够简单——双击即运行，无需任何配置。

---

## 三、破局思路：Tauri 桌面应用

在上述约束下，我放弃了传统的“服务器对接服务器”思路，转而将“桥梁”直接搭建在客户端本地。

选择 Tauri 框架作为技术基座，原因如下：

1. **前端可直接处理 SM2 加密**：Tauri 前端运行在 WebView 中，天然支持 JavaScript。我直接从 HIS 登录页面提取出它使用的旧版本 SM2 库文件，在前端中引用，完美复现 HIS 的登录加密逻辑——这是纯后端方案无法做到的。
2. **不占用服务器资源**：全部计算压力转移到医生办公电脑上，无需额外购置或配置任何服务器。
3. **单一二进制交付**：Tauri 应用编译为单一 exe 文件，检验科医生双击即可运行，零依赖、零配置。

---

## 四、核心架构：内嵌反向代理

为了让前端能够调用 HIS 接口，我需要解决两个问题：

- **问题一**：前端（WebView）直接请求 HIS 会触发跨域拦截
- **问题二**：HIS 对请求头有苛刻校验

解决方案是：**在 Tauri 应用的后端（Rust）中启动一个轻量级反向代理服务**。

核心流程如下：

```
┌─────────────────────────────────────────────────────────────────┐
│              检验科医生办公电脑                                   │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Tauri 前端（WebView）                                   │ │
│  │  1. 引用 HIS 旧版 SM2 库 → 加密密码                     │ │
│  │  2. 请求本地代理：http://127.0.0.1:随机端口/his/login  │ │
│  └────────────────────┬──────────────────────────────────────┘ │
│                       │  （本地请求，无跨域）                    │
│  ┌────────────────────▼──────────────────────────────────────┐ │
│  │  反向代理服务（Axum，随机端口）                           │ │
│  │  /his/  → HIS 系统（服务商托管）                        │ │
│  │  /lis/  → LIS 服务器（院内自建）                        │ │
│  │  功能：注入 Referer、维持 Cookie、清洗逐跳头            │ │
│  └────────────────────┬──────────────────────────────────────┘ │
└───────────────────────┼──────────────────────────────────────┘
                        │  （Server-to-Server，无跨域限制）
            ┌───────────┴───────────┐
            ▼                       ▼
    ┌───────────────┐       ┌───────────────┐
    │  HIS 服务器    │       │  LIS 服务器   │
    └───────────────┘       └───────────────┘
```

Tauri 后端作为代理，替代前端完成与 HIS 的通信，从而完美规避了浏览器的跨域限制。

---

## 五、技术选型

| 组件 | 选型 | 理由 |
|-|-|-|
| 桌面框架 | Tauri 2 | 前端 WebView 天然支持 JS，编译为单一二进制 |
| 代理 Web 框架 | Axum 0.8.6 | 基于 Tokio 的异步框架，生态成熟 |
| HTTP 客户端 | Reqwest 0.12.24 | 自动 Cookie 存储，保持会话 |
| 异步运行时 | Tokio 1.48.0 | Tauri 后端默认使用 Tokio |
| CORS 处理 | Tower-HTTP 0.6.6 | Axum 官方中间件，配置灵活 |

---

## 六、核心实现要点

### 6.1 代理服务启动

代理服务在 Tauri 应用启动时自动初始化，绑定随机端口以规避冲突：

```rust
pub async fn start_proxy() -> Result<String, Box<dyn Error>> {
    let mut routes = HashMap::new();
    routes.insert("/his/", his_url);
    routes.insert("/lis/", lis_url);

    let listener = TcpListener::bind("127.0.0.1:0").await?;
    let proxy_url = format!("http://{}", listener.local_addr()?);

    tokio::spawn(async move {
        let app = Router::new()
            .fallback(send_request)
            .with_state(ProxyState { routes })
            .layer(cors_layer());
        serve(listener, app).await?;
    });

    Ok(proxy_url)
}
```

### 6.2 请求转发与头部处理

代理的核心逻辑包括路由匹配、逐跳头清洗、Referer 注入和请求转发，确保 HIS 能够正常响应。

```rust
async fn send_request(
    State(state): State<ProxyState>,
    request: AxumRequest<Body>,
) -> Result<AxumResponse<Body>, Infallible> {
    // 匹配路由前缀 → 转发至对应后端
    // 清洗 Connection、Keep-Alive 等逐跳头
    // 为 /his/ 路由动态注入合法 Referer
    // 使用全局 Client 发送请求，自动维持 Cookie
}
```

### 6.3 会话保持

使用 `OnceLock` 创建全局唯一的 `reqwest::Client`，启用 Cookie 存储，登录后 `JSESSIONID` 自动保存，后续请求自动携带，无需额外处理。

```rust
pub fn client() -> &'static Client {
    static CLIENT: OnceLock<Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        Client::builder()
            .cookie_store(true)
            .timeout(Duration::from_secs(15))
            .build()
            .unwrap()
    })
}
```

---

## 七、业务价值

| 维度 | 成果 |
|-|-|
| 效率 | 消除了 HIS → LIS 的人工重复录入，大幅提升检验科工作效率 |
| 成本 | 零服务器投入，仅利用现有办公电脑即可运行 |
| 部署 | 单一 exe 文件，双击即用，无任何配置门槛 |
| 数据 | 打通了 HIS 与 LIS 之间的数据孤岛，实现了患者信息与检验申请的自动同步 |

---

## 八、总结

这个项目始于 LIS 系统搭建过程中的一个瓶颈问题：**HIS 的数据无法自动进入 LIS，而 HIS 是一个我无权触碰的黑盒。**

最终的技术路线——Tauri + 内嵌反向代理——完全由约束条件推导而来：

- HIS 的 SM2 加密只有 JS 版本可用，决定了前端必须包含 JavaScript 运行环境
- 我院财力有限，无法配置高性能服务器，决定了方案必须零服务器依赖
- 用户是非技术背景的检验科医生，决定了交付物必须是双击即用的单一文件

Tauri 恰好同时满足了这三条约束，而内嵌的反向代理则在此基础上优雅地解决了跨域问题和头部校验问题，让 HIS 与 LIS 之间的数据通道得以贯通。

> **"技术方案没有标准答案，只有最适配约束条件的答案。"**

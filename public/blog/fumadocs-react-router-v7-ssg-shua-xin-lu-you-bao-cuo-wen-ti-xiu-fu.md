---
title: "Fumadocs + React Router v7 SSG 刷新路由报错问题修复"
slug: "fumadocs-react-router-v7-ssg-shua-xin-lu-you-bao-cuo-wen-ti-xiu-fu"
date: 2026-06-20
updated: 2026-06-22
category: "开发日志"
section: "开发日志"
source: "https://zcnbjk09hu9v.feishu.cn/wiki/NStWwxPwAi8hobk54FHcXKTynCb"
source_token: "JWsEdPGbjoov9kxreOGc3ZkunOe"
order: 0
description: "本项目基于 Fumadocs + React Router v7 搭建多语言文档站点，采用 SSG 静态预渲染模式（ssr: false + prerender: true），最终以纯静态资源托管在 CDN 上，依赖预渲"
---
## 一、背景介绍

本项目基于 **Fumadocs + React Router v7** 搭建多语言文档站点，采用 SSG 静态预渲染模式（`ssr: false + prerender: true`），最终以纯静态资源托管在 CDN 上，依赖预渲染 HTML 保障 SEO 效果。

与原生 React Router 项目不同，Fumadocs 做了上层强封装：**项目无自定义 entry 入口**，由框架统一接管路由初始化、模块注册、页面水合全流程，原生 RRv7 的执行时序与模块快照机制被框架改造，存在未知兼容性风险。

项目原有实现：文档页面通过路由 `loader` 在运行时读取文档目录树（page tree），用于渲染侧边栏结构，同时依靠 SSG 预渲染实现静态页面输出。

但该实现出现了**环境差异化异常**：开发环境完全正常、客户端跳转正常，仅生产 SSG 打包后刷新页面必现报错，导致线上可用性受损。

## 二、G — Goal 修复目标（Bug → 可用）

### 1. 现存故障问题

生产 SSG 环境下，**所有带有 loader 的路由页面**，刷新页面/手动输入 URL 会抛出：`No result found for routeId`。

现象特征：

- 客户端内部跳转：✅ 正常
- 页面刷新/直访带 loader 页面：❌ 必现报错
- 无 loader 的纯静态页面：✅ 正常
- Vite 开发环境：✅ 完全正常
- 与路由路径、通配符、loader 返回值无关（空 loader 也会报错）

### 2. 本次修复核心目标

- 彻底解决 SSG 生产环境刷新路由数据丢失报错，恢复线上页面可用性；
- 保留全站 SSG 预渲染能力、多语言 MDX 渲染能力，不降级 SEO；
- 解决服务端 runtime 混入客户端 bundle 导致的`node:path` 浏览器报错；
- 清理冗余服务端依赖，精简客户端打包体积；
- 规避底层框架未知兼容问题，产出长期稳定、可维护的实现方案。

## 三、R — Result 最终实现结果

### 1. 修复成果

- 问题彻底解决：SSG 模式下所有带路由的页面刷新、直访均不再报错，线上完全稳定；
- SEO 无损：文档索引页保持完整预渲染静态 HTML，预渲染能力完全保留；
- 包体积优化：成功剥离 fumadocs 服务端 runtime，客户端 bundle 减少约 200KB；
- 构建影响极小：新增页面树构建脚本仅增加 0.8s 构建耗时，整体涨幅＜5%。

### 2. 方案客观代价（取舍）

- 子页面依赖 `clientLoader` 动态加载 MDX，首屏存在 200\~500ms 轻微延迟；
- MDX 增删改名后，需要重启 Dev 服务才能更新目录树；
- 新增构建脚本与静态生成产物，小幅增加项目维护成本。

### 3. 前期全部无效尝试

为解决报错，前期多轮调试均无效，验证不可行：

- 手动挂载路由模块到 `window.__reactRouterRouteModules`
- 根组件外层包裹 `Suspense`
- 拆分通配路由为精确路由
- 修改路由发现模式`routeDiscovery`
- loader 重定向、loader 返回空对象、混用 clientLoader 等

结论：**所有针对水合、路由模块注册的表层修复均无效，必须换架构方案规避**。

## 四、A — Analyze 问题分析（可能根因，非定论）

### 1. 问题核心特征

经过完整测试：问题**与路由路径、通配符无关**，触发条件唯一：SSG 生产环境 + 页面存在 `loader` 函数。

### 2. SSG 流程现象推导

React Router v7 SSG 标准流程：

1. **构建阶段**：Node 环境执行 loader，将数据序列化存入 HTML/.data 文件；
2. **水合阶段**：客户端根据 `window.__reactRouterRouteModules` 匹配路由，反序列化恢复预渲染数据；
3. **异常表现**：带 loader 的路由模块水合阶段无法正确恢复匹配，最终抛出 routeId 找不到。

### 3. 三类疑似成因（未裸 RRv7 验证，仅现象推断，不作死结论）

- **猜想1：Fumadocs 封装兼容问题**  
Fumadocs 取消自定义 entry、接管全局路由生命周期，其 `source/collections/server` 逻辑未兼容 RR7 SSG + loader 场景，导致模块注册时序错乱。
- **猜想2：React Router v7 原生边缘缺陷**  
RR7 水合快照机制在部分静态预渲染边界场景，无法正确固化/恢复带 loader 的路由模块映射。
- **猜想3：双框架耦合导致的未知行为**  
Fumadocs 封装逻辑 + RR7 SSG 序列化机制 组合触发了官方未覆盖的兼容 bug。

**关键说明：暂无精准底层根因，所有分析为现象推导，不做绝对定论。**

**通用复现佐证：该问题并非项目个性化bug，Fumadocs 官方默认脚手架搭建的 RRv7+SSG 文档项目，开启路由 loader、静态预渲染模式后，均会复现同款页面刷新路由匹配报错，属于框架组合的通用兼容缺陷。**

### 4. 方案选型对比与最终决策

**方案一：硬修水合时序/路由模块逻辑**

- 缺点：侵入框架底层、无官方方案、版本升级必失效、根因不明、稳定性不可控。

**方案二：规避式重构 — 弃用运行时 loader，改为构建期静态生成**

- 优点：彻底绕开水合、序列化、模块匹配整套异常链路；构建/运行时解耦；消除服务端代码泄漏；适配纯静态 CDN。
- 取舍：接受轻微体验与维护成本，换取线上 100% 稳定。

**最终选择：方案二（规避式重构）**

## 五、实现落地步骤 & 迭代清单

### 1. 完整落地实现步骤

### 1. 完整落地实现步骤

1. **新增构建脚本**：编写 `build-page-trees.mjs`，构建期扫描 MDX、\_meta.ts，按多语言生成 page tree 并输出为静态 TS 文件；
2. **配置 Vite 自动触发**：新增 Vite 插件，在 `configResolved`阶段子进程执行脚本，规避 Rolldown 打包问题；
3. **切断服务端依赖链路**：将 `buildMarkdownUrl` 从服务端依赖文件抽离为纯前端工具模块；
4. **改造路由页面**：删除 docs 路由 loader，页面直接 import 静态 pageTree 数据；
5. **修复组件匹配问题**：根据 locale 自动补全`.mdx/.zh.mdx` 后缀，保证 clientLoader 可以精准匹配组件；
6. **完善构建流程**：在 prebuild 中绑定生成脚本，保证构建产物与源码一致。

### 2. 本次迭代文件变更清单

| 文件 | 操作 | 作用 |
|-|-|-|
| scripts/build-page-trees.mjs | 新增 | 构建期扫描生成多语言静态 page tree |
| vite.config.ts | 修改 | 注册自动构建插件，执行生成脚本 |
| app/lib/markdown-url.ts | 新增 | 纯前端安全工具函数，隔离服务端 runtime |
| app/lib/source.ts | 修改 | 改为重导出工具函数，切断依赖链 |
| app/routes/docs.tsx | 修改 | 删除 loader、接入静态数据、补全 MDX 后缀匹配 |
| app/generated/page-trees.ts | 自动生成 | 静态目录树产物 |
| package.json | 修改 | prebuild 绑定生成脚本 |

## 六、I — Insight 规律总结（踩坑沉淀 + 通用经验）

### 1. 框架组合适配规律

Fumadocs 屏蔽原生 entry、重写路由水合流程后，**原生 React Router 文档方案完全不适用**。SSG 场景下尽量避免使用路由 loader 承载结构化数据，极易触发时序、模块快照、水合匹配异常。未知底层 bug 优先**规避式重构**，不硬啃底层源码。

### 2. 开发环境欺骗性规律

Vite HMR 动态刷新模块快照，会掩盖大量生产 SSG 独有的水合、模块注册、数据序列化 bug。**dev 正常 ≠ 生产正常**，预渲染功能必须打包静态部署复测。

### 3. 前后端代码隔离铁律（本次最大踩坑点）

只要工具函数与 `server-only` 模块同文件，即使函数本身无服务端逻辑，也会连带打包服务端 runtime 进客户端，导致 node API 报错。**必须按运行环境拆分文件，而非业务语义拆分**。

### 4. Vite 配置打包避坑规律

vite.config 会被 Rolldown 打包，禁止在配置内直接执行 `node:path / node:fs` 逻辑。所有 Node 原生操作，统一下沉到独立脚本通过子进程调用，避免内置模块被错误内联。

### 5. MDX 动态路由匹配规范

多语言文档站的组件注册 key 带文件后缀，动态渲染时必须严格对齐后缀规则，不能仅靠 slug 拼接，否则会出现组件匹配失败、页面空白。

### 6. 疑难 Bug 修复决策规律

当问题根因无法精确定位、属于框架耦合黑盒问题时：**不纠结根因、优先规避问题**。少量可接受的体验/维护代价，远优于线上不稳定、版本不可升级的风险。

## 七、后续优化注意点

- 当前构建脚本仅在 Vite 启动/打包时执行，可新增 `handleHotUpdate` 实现 MDX 文件热更新自动刷新目录树；
- `clientLoader` 匹配失败无显性报错，需增加页面 fallback 兜底，提升容错性；
- 构建脚本需增加异常捕获，避免 prebuild 失败阻断整体打包流程；
- 大规模文档场景可对 pageTree 进行分片生成，降低构建内存开销。

本复盘对应的完整项目源码已开源，所有修复逻辑、构建脚本、路由改造均可查阅：

[https://github.com/litefytop/litefy](https://github.com/litefytop/litefy)

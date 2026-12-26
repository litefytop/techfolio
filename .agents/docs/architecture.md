# 架构

CodeCorridor 是一个纯静态导出的 Next.js 单仓站点：构建期把内容数据渲染成 HTML（`output: 'export'`），运行时没有服务端。三种呈现模式共用同一份内容数据——标准简历主页（`/`，SSG）、2D 展厅（`/studio`）、3D 展厅（`/studio3d`，早期 3D 实验路由保留兼容）。`content/` 是展示数据的单一数据源，`app/` 与 `components/` 只负责渲染与交互，`ui/litefy/` 是自研组件库 Litefy 的源码分发。

## 技术选型

- Next.js 16（App Router + 静态导出 + Turbopack）：产物为纯静态，可直接部署 Cloudflare Pages 免费层，无服务器成本。
- React 19 + TypeScript（strict，target ES2022）：全量类型覆盖。
- Tailwind CSS 4（@tailwindcss/turbopack）+ Litefy UI：组件按源码分发（`litefy.json` 管清单），主页样式只从 `app/site.css` 进入，展厅样式只从各自 layout 加载 `app/globals.css`，两套互不干扰。
- three + @react-three/fiber + drei：仅 `/studio` 沙盘使用，独立 chunk。
- shiki（`lib/flow-highlight.ts`，代码高亮）；@xyflow/react（`components/works/FlowCanvas.tsx`，节点图）。

## 模块划分

| 模块 | 位置 | 职责 |
| --- | --- | --- |
| 路由 | `app/` | `/` 主页（SSG）、`/notes` 手记、`/lab` 算法可视化索引 + `/lab/[id]` 单个算法展示页（按 id 渲染 `components/lab/demos/` 的 React 客户端组件，样式按 `.lab-demo-<id>` 作用域隔离，无 iframe）、`/skills` 技能索引 + `/skills/[id]` 技能详情（概览 / 安装方式 / 在线预览，预览读 `content/agent-skills/` 快照）、`/studio`、`/studio3d`；样式入口按路由隔离 |
| 主页组件 | `components/site/` | Header / Section / CorridorMap / WorkCard / Timeline / Stack / Footer |
| 沙盘组件 | `components/studio/` | Scene / Guide / Furniture / HUD / 浮层 |
| 作品与早期 3D | `components/works/`、`components/studio3d/` | 作品展示（含 FlowCanvas 节点图）与早期 3D 路由 |
| 内容数据 | `content/` | projects.ts（五作品单一数据源）、shelf.ts（主页编排）、site.ts（站点画像）、skills.ts（技能介绍与 Gitee 仓库链接）、stations/hotspots 系列（沙盘坐标）；技能本体在独立仓库 agent-skills |
| 组件库 | `ui/litefy/` | Litefy UI 源码（components / skins / styles / utils），由 litefy CLI 维护 |
| 工具 | `lib/` | markdown.ts（手记渲染管线）、notes.ts（手记数据层）、capability.ts、flow-highlight.ts |
| 文档 | `docs/` | 沙盘渲染蓝图、作品数据蓝图、交接文档 |

## 关键流程

1. **主页构建期渲染**：`content/shelf.ts` 编排五个房间、构建轨迹、技术栈 → `app/page.tsx` SSG 输出，构建后即定稿。
2. **沙盘交互**：点击地面 / 电脑 / 房间导航，深链 `?station=Sx` 直达站位（S1 走廊电视 / S3 机房 / S4 DR / S5 检验科 / S7 体检中心）；世界坐标 1m = 20px，与 stations.ts / hotspots.ts 同源。
3. **数据共用**：`content/projects.ts` 同时供主页卡片、沙盘屏幕、浮层使用，改一处三处同步，不允许在组件里另存副本。

## 已知约束

- 静态导出：没有服务端运行时，不能新增 API 路由或依赖请求时的服务端逻辑。
- three/R3F 只进 `/studio` chunk，主页包体不能被 3D 依赖污染。
- 样式隔离与品牌色挂载点（`data-brand="indigo"` 挂 `<html>`）见 README「Litefy UI」一节的两条坑，回退会导致样式互相覆盖。
- 内容边界：个人隐私与未脱敏设备信息一律不上网。

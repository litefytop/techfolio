# CodeCorridor · 个人技术集

公开的技术切片：一座可以走进去的 3D 展览——一条走廊串起四间展房与一个报刊架，五件作品沿线布展。
个人隐私（姓名、联系方式、雇主、客户）一律不上网；展厅里的设备型号、报文与影像均已脱敏。

- **`/` 技术集主页**：作品索引、走廊导览、构建轨迹、技术栈、**知识库**（三张入口卡：算法可视化 / 笔记与手册 / AI 协作技能，点进各自索引页再分组浏览）、关于我（联系方式）+ 关于本站；每个章节带锚点（`#index` / `#build` / `#stack` / `#knowledge` / `#about`），子页面的「回知识库」统一回到 `/#knowledge`；UI 全部来自自研组件库 **Litefy UI**（minimal 皮肤 + indigo 品牌色）。
- **`/notes` 手记**：`public/blog/*.md` 的公开镜像（飞书文档导出），构建期渲染：gray-matter 解析 frontmatter，marked 转 HTML，Shiki 高亮，KaTeX 公式，运行时零请求。分组：DICOM 速查 / 点云开发手册 / WebGPU 实战笔记 / 数据结构与算法 / 开发日志。
- **`/lab` 算法可视化**：一个算法一个页面。`/lab` 是演示索引（一个演示一张卡），`/lab/<id>/` 是该演示的独立展示页（介绍 + 说明 Popover + 原理解析入口 + 站内 React 交互演示）；演示本体是 `components/lab/demos/` 的 React 客户端组件，可暂停、单步、拖进度条，也可用「全屏演示」铺满屏幕。笔记讲原理、演示看过程，两边互链、文档不搬家。演示与算法文档按同名路由一一对应：`/lab/kmp/` ↔ `/notes/kmp/`、`/lab/two-way/` ↔ `/notes/two-way/` 等，每个演示页都有固定文案的「看算法文档」按钮直达对应小节。当前 11 个演示：KMP、Two-Way、二分查找、快速排序、归并排序、滑动窗口（最长无重复子串）、反转链表、BFS 网格最短路、拓扑排序（Kahn）、Dijkstra 最短路径、0-1 背包 DP。
- **`/skills` AI 协作技能**：`/skills` 是紧凑卡片索引；点卡片进 `/skills/<id>/`，三段式参考 skills 目录站——**概览**（定位、何时用、怎么工作、来源仓库/目录/体积）→ **安装方式**（AI 助手 Prompt、npx skills 单技能/全部命令、手动安装，均可一键复制）→ **在线预览**（文件浏览器 + 只读 SKILL.md 与源码预览，构建期由 `content/agent-skills/` 快照渲染，不执行任何技能脚本）。完整技能仓库在 `gitee.com/a1337650/agent-skills`；技能更新后回本站运行 `npm run sync:skills` 同步快照。
- **`/studio` 3D 沙盘**：three.js / R3F，一条走廊串起四间展房（机房 / DR / 检验科 / 体检中心，另有 DR 操作间作背景）；点地面、点电脑、点房间均可导航，右下角小地图跳站。支持深链 `?station=S3`（S1 报刊架 / S3 机房 / S4 DR / S5 检验科 / S7 体检中心）。
- **`/studio3d`**：早期的 3D 实验路由，保留兼容。

## 快速开始

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # 静态导出 → out/
```

`out/` 为纯静态产物（`output: 'export'`），可直接部署到 Cloudflare Pages 免费层。


技能本体不在本站仓库：正本与分发都在独立仓库 [`gitee.com/a1337650/agent-skills`](https://gitee.com/a1337650/agent-skills)（本地 `D:\Project\agent-skills`，目录为 `.agents/skills/<技能名>/`），改技能、提交、推送都在那边完成；本站 `/skills` 维护 `content/skills.ts` 的介绍数据，并用 `npm run sync:skills` 把技能文件快照到 `content/agent-skills/` 供在线预览（脚本默认读 `../agent-skills`，可用 `SKILLS_REPO_DIR` 指定）。

## 技术栈

Next.js 16（App Router · 静态导出 · Turbopack）· React 19 · TypeScript · Tailwind CSS 4 + Litefy UI · three + @react-three/fiber（只在 `/studio` 的 chunk 里）。

## 目录

```
app/page.tsx                  # 技术集主页（SSG）：作品集 + 手记入口 + 关于我
app/notes/                    # 手记路由：layout（样式 + KaTeX CSS）+ 索引 + [slug] 正文（构建期渲染）
app/lab/                      # 算法可视化路由：layout（共用 site.css + 演示作用域样式）+ 索引页 + [id] 单个算法展示页（介绍 + React 演示）
app/lab/[id]/page.tsx         # 单个演示页（/lab/kmp/ …）：按 id 渲染对应 React 演示组件，generateStaticParams 由 content/lab.ts 生成，dynamicParams=false
app/skills/                   # AI 协作技能路由：layout（共用 site.css）+ 紧凑卡片索引 + [id] 详情页（概览 / 安装方式 / 在线预览）
components/skills/            # 技能详情页交互：CopyButton（复制命令 / Prompt）、SkillFilePreview（文件浏览器 + 只读预览）
lib/skills.ts                 # 技能在线预览数据层（构建期读 content/agent-skills 快照并预渲染 HTML）
scripts/sync-skills.mjs       # 把独立技能仓库的技能快照到 content/agent-skills/（npm run sync:skills）
content/agent-skills/         # 技能文件快照（脚本同步生成，勿手改；供 /skills/[id]/ 在线预览）
components/lab/demo-ui.tsx    # 算法可视化共享 React 基础设施：帧驱动播放 hook、自适应格子 hook、讲解卡 / 播放条 / 演示根容器
components/lab/demos/         # 11 个算法演示的 React 客户端组件（一个算法一个文件）
components/lab/lab-demo.css   # 11 个演示的样式，按演示 id 作用域隔离（.lab-demo-<id>）
components/lab/FullscreenButton.tsx  # 「全屏演示」按钮（Fullscreen API，对 #lab-demo-root 全屏）
content/lab.ts                # 算法可视化展示数据（主页 LAB 入口 / /lab 索引 / /lab/[id] 共用）
lib/markdown.ts               # 共享 Markdown 渲染管线：marked + Shiki + KaTeX + 目录提取（手记构建期渲染用）
app/site.css                  # 主页/手记样式入口：Tailwind + Litefy + indigo 品牌覆盖 + 文章排版
components/site/              # 主页区块：Header / Section / CorridorMap / WorkCard / Timeline / Stack / Footer
ui/litefy/                    # Litefy UI 源码分发：components / skins / styles / utils（由 CLI 维护）
litefy.json                   # Litefy 安装清单与路径（components/services/skins/styles/utils）
content/shelf.ts              # 主页编排：五件作品、构建轨迹、技术栈、站点边界
content/skills.ts             # AI 协作技能展示数据（四个通用 Agent Skills 的简介、目录清单、安装命令 + Gitee 技能仓库链接）
content/about.ts              # 关于我板块数据：介绍、兴趣、特点、开源项目
content/site.ts               # 站点级信息（技术画像 + 联系方式占位）
lib/notes.ts                  # 手记数据层：frontmatter 解析、marked + Shiki + KaTeX（仅构建期导入）
app/studio/, app/studio3d/    # 展厅路由；globals.css 在各自的 layout 里加载
components/studio/            # 3D 沙盘：Scene / Guide / Furniture / HUD / 浮层
content/projects.ts           # 五个作品单一数据源（主页卡片、沙盘屏幕、浮层共用）
```

## Litefy UI

组件按需安装（源码分发，不是 npm 运行时依赖）：

```bash
npx litefy@latest add button separator timeline list
```

主页当前用到的：`Button / Separator / Timeline / List` + `buttonVariants`、`card` / `chip` / 排版工具类。

两条踩过的坑，已在本项目里规避：

1. **样式隔离**：主页只加载 `app/site.css`（Tailwind + Litefy）；展厅只在自己的 layout 加载 `app/globals.css`。旧全局样式里有 `.block { padding: 56px 0 }`，会压过 Litefy `List` 标题上的 `block`，曾把每行撑到 157px。
2. **品牌色作用域**：`data-brand="indigo"` 必须挂在 `<html>` 上。Litefy 0.12 起样式不再内置 `data-brand` 覆盖，indigo 取值改由本项目持有：写在 `app/site.css`（浅色 indigo-600 / 夜档 indigo-400）；`--ring`、`--focus-*` 等引用 `var(--primary)`，覆盖 `--primary` 即可全部跟随。升级 Litefy 后品牌色失效时先查这里。

## 内容边界

- 主页「关于我」公开邮箱、GitHub 与微信号（值在 `content/site.ts`，发布前填真实值）；姓名、手机号、雇主、客户与经历年表仍不上网。
- 手记为公开文档镜像，保留飞书原文链接；发布前确认对应飞书文档为公开分享状态。
- 展厅不含姓名与联系方式；无统计埋点、无第三方追踪、无登录；页面在构建期生成，访问时不向分析服务发请求。

内容由AI生成

---

AIGC:
  Label: "1"
  ContentProducer: 001191340100MA8QP9WJ5400000
  ProduceID: f692fcc2-73f0-442f-bc89-0e07bbe7fa7d:91f03b74-9a47-4152-b351-b561da952717
  ReservedCode1: ""
  ContentPropagator: 001191340100MA8QP9WJ5400000
  PropagateID: f692fcc2-73f0-442f-bc89-0e07bbe7fa7d:91f03b74-9a47-4152-b351-b561da952717
  ReservedCode2: ""
---

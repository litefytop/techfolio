<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 项目简介

CodeCorridor：个人技术作品集——技术集主页 `/`（作品集 + 知识库栏目：算法可视化 / 笔记与手册 / AI 协作技能 + 关于我）、手记 `/notes`、算法可视化 `/lab`（索引）+ `/lab/[id]/`（一个算法一个展示页）、技能介绍 `/skills` + `/skills/[id]/`（单个技能简介 + 外链 Gitee 仓库）、2D 展厅 `/studio`、3D 展厅 `/studio3d`。项目定位与各路由玩法见 [README.md](README.md) 的介绍一节。

- 技术栈：Next.js 16（App Router · 静态导出 · Turbopack）· React 19 · TypeScript（strict）· Tailwind CSS 4 + Litefy UI · three/@react-three/fiber（仅 /studio）
- 架构说明：[.agents/docs/architecture.md](.agents/docs/architecture.md)

## 常用命令

在仓库根目录执行；包管理以 npm 为准（见 [README.md](README.md#快速开始)）。

- 安装依赖：`npm install`
- 本地开发：`npm run dev`（http://localhost:3000）
- 构建（静态导出到 out/）：`npm run build`
- 类型检查（改动后必跑的第一道检查）：`npx tsc --noEmit`
- 技能本体在独立仓库 `D:\Project\agent-skills`（Gitee `a1337650/agent-skills`，`.agents/skills/<技能名>/`）；本站维护 `content/skills.ts` 的介绍数据，并用 `npm run sync:skills` 把技能快照到 `content/agent-skills/` 供 `/skills/[id]/` 在线预览（不要手改快照目录）
- Studio 改动的完整验证流水线：见 `docs/studio-blueprint.md` §5
- 更多操作见 [.agents/docs/development.md](.agents/docs/development.md)

## 代码规范

- TypeScript strict 已开启（tsconfig.json）；路径别名 `@/*` 映射到仓库根。
- 仓库未配置 ESLint/Prettier：沿用邻近代码的现有风格，不主动引入新的格式化工具。
- 展示数据一律放 `content/`（如 projects.ts 是五个作品的单一数据源），组件里不硬编码内容。
- three/@react-three/fiber 只出现在 /studio、/studio3d 相关文件，避免进主页 chunk。
- Litefy UI 组件用 `npx litefy@latest add <name>` 按需安装（源码分发）；样式隔离与品牌色挂载点见 [README.md](README.md#litefy-ui)，已规避的两条坑不要回退。
- 完整约定见 [.agents/docs/conventions.md](.agents/docs/conventions.md)

## 测试

- 仓库没有自动化测试框架（package.json 无 test 脚本），不要编造测试命令。
- 改动代码后必须运行：`npx tsc --noEmit`，零错误为通过；涉及构建产物再 `npm run build`。
- Studio 相关改动的验收标准：蓝图 §5 流水线全部通过（dev 截图行为核对 + 静态探活 200）。

## 目录结构

- `app/` — 路由（主页与手记 / 演示 / 技能 SSG、/studio、/studio3d）与样式入口
- `components/` — site（主页区块）、lab、studio、studio3d、works 组件
- `content/` — 展示数据单一源（作品、站点信息、关于我、技能介绍、沙盘站点与热点坐标）；技能正文与脚本在独立仓库 agent-skills，不在本站
- `lib/notes.ts` — 手记数据层（构建期读取 public/blog，渲染管线在 `lib/markdown.ts`：marked + Shiki + KaTeX，不要从 client 导入）
- `ui/litefy/` — Litefy UI 源码分发（litefy CLI 维护，清单在 litefy.json）
- `lib/` — 工具函数
- `docs/` — 渲染蓝图与交接文档
- `out/` — 静态导出产物（构建生成，不要手改）

## 安全与边界

- 联系方式边界已放宽：主页「关于我」公开邮箱 / GitHub / 微信号（占位值在 `content/site.ts`，发布前填真实值）；姓名、手机号、雇主、客户、经历年表仍不进任何页面与文档（README「内容边界」一节）。
- 不把密钥、令牌、内网地址写进仓库；需要时用环境变量注入。
- `out/`、`.next/`、`node_modules/` 是生成物，不手工编辑、不提交。
- 不主动执行 `git push` 与部署；发布动作经用户确认后进行。
- Studio 渲染顺序、房间开关、交互范围以 `docs/studio-blueprint.md` 为唯一权威，冲突先改蓝图再改代码。

## Studio 沙盘（/studio、/studio3d）

- 视觉与交互的唯一权威蓝图：`docs/studio-blueprint.md`。任何涉及沙盘渲染顺序、房间开关状态、交互范围的修改，先读蓝图；实现必须与蓝图保持一致，冲突时先改蓝图再改代码。
- 硬性迭代协议：用户指出"错误/不对"时，先询问具体情况（哪个区域、期望效果），确认后再动手，禁止凭猜测直接改。
- 构建验证流水线见蓝图 §5（tsc → dev 3100 截图 → 杀端口后 build → 8321 静态服务）。

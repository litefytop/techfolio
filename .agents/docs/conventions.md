# 约定

## 代码风格

- TypeScript strict（tsconfig.json），路径别名 `@/*` 指向仓库根。
- 未配置 ESLint / Prettier：沿用邻近代码风格，不主动引入格式化工具或配置文件。
- 目录职责：展示数据进 `content/`（单一数据源），渲染逻辑进 `components/`，路由与样式入口在 `app/`。
- `ui/litefy/` 由 litefy CLI 维护（清单 `litefy.json`），不手改其中的生成文件；组件按需安装：`npx litefy@latest add <name>`。
- 新增第三方依赖前先征询；现有依赖均能在 package.json 里对上用途。

## 分支与提交

- 主分支 `main`；提交信息用 Conventional Commits（`feat:` / `fix:` 前缀 + 中文描述，见 git log 现状）。
- 仓库无分支保护与 CI，合入前自查 `npx tsc --noEmit` + `npm run build`。

## 评审

- 个人项目，无正式评审流程。合入标准：tsc 零错误 + build 成功；Studio 改动加蓝图 §5 截图与探活验收。
- 硬性迭代协议：用户指出「错误/不对」时，先询问具体情况（哪个区域、期望效果），确认后再动手，禁止凭猜测直接改（与 AGENTS.md 同源）。

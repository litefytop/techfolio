# 开发指南

## 环境要求

- Node.js + npm（Next.js 16 + React 19 项目）。
- 仓库同时存在 `package-lock.json` 与 `pnpm-lock.yaml`，日常命令按 README 以 npm 为准。
- 无数据库、无外部服务依赖，构建与运行完全本地。

## 搭建步骤

在仓库根目录执行：

1. `npm install`
2. `npm run dev` → http://localhost:3000
3. 依次过一眼 `/`（主页）、`/studio`（2D 展厅）、`/studio3d`（3D 展厅）确认可用。

## 日常命令

- `npm run dev` — 本地开发（http://localhost:3000）
- `npm run build` — 静态导出到 `out/`（必须在仓库根执行，cwd 不要在 out/ 里）
- `npx tsc --noEmit` — 类型检查，改动后必跑
- Studio 验证用的临时脚本放系统临时目录（蓝图惯例 `cc-tph.mjs` / `cc-ctl.mjs`），不进仓库

## 测试

- 仓库没有自动化测试框架（package.json 无 test 脚本）。验证标准：
  1. `npx tsc --noEmit` 零错误；
  2. `npm run build` 成功；
  3. Studio 改动另走蓝图 §5 流水线：dev 3100 截图核对行为（默认 / 低角度淡墙 / 点击飞行 / Q/E 旋转 / 移动端拦截）→ 杀 3100/8321 → build → `python http.server 8321`（WorkingDirectory=out/）→ 探活 200。

## 调试

- dev 服务器日志直接在终端输出。
- 样式问题先确认加载入口：主页是 `app/site.css`，展厅是各自 layout 里的 `app/globals.css`，两者不能混。
- 沙盘深链调试：`/studio?station=S3` 直达机房站位（支持 S1 / S3 / S4 / S5 / S7）。

## 发布

- `npm run build` → `out/` 纯静态产物 → 部署 Cloudflare Pages 免费层（见 README）。
- 无 CI、无自动发版；发布动作由用户确认后执行。

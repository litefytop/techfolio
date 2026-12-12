<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Studio 沙盘（/studio、/studio3d）

- 视觉与交互的唯一权威蓝图：`docs/studio-blueprint.md`。任何涉及沙盘渲染顺序、房间开关状态、交互范围的修改，先读蓝图；实现必须与蓝图保持一致，冲突时先改蓝图再改代码。
- 硬性迭代协议：用户指出"错误/不对"时，先询问具体情况（哪个区域、期望效果），确认后再动手，禁止凭猜测直接改。
- 构建验证流水线见蓝图 §7（tsc → dev 3100 截图 → 杀端口后 build → 8321 静态服务）。

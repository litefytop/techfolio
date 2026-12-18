// 全站外链站点地址（书架浮层 / 项目卡内嵌共用一处，改这里即全站生效）。
//
// 开发 / 生产切换：
//   生产（默认）：什么都不用做，下面默认值就是线上 litefy.top。
//   开发联调 litefy 源码：在项目根建 .env.local（已被 .gitignore 忽略，不会误提交）写一行：
//     NEXT_PUBLIC_LITEFY_BASE=http://localhost:<litefy dev 端口>
//   重启 dev server 后，书架与 litefy 电脑的内嵌即指向本地 litefy（本地 dev 服务器不发
//   CSP 头，内嵌无障碍）；删掉 .env.local 即回到生产地址。
//
// ⚠️ 若改动默认生产地址，需同步更新 public/_headers 里的 frame-src（当前 https://litefy.top）。
export const LITEFY_BASE = process.env.NEXT_PUBLIC_LITEFY_BASE || 'https://litefy.top'

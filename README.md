# CodeCorridor · 个人技术集

公开的技术切片：一条走廊、五间房，以及一座可以走进去的 3D 沙盘。
个人隐私（姓名、联系方式、雇主、客户）一律不上网；展厅里的设备型号、报文与影像均已脱敏。

- **`/` 技术集主页**：作品索引、走廊导览、构建轨迹、技术栈、关于本站；UI 全部来自自研组件库 **Litefy UI**（minimal 皮肤 + indigo 品牌色）。
- **`/studio` 3D 沙盘**：three.js / R3F，五间房 + 一条走廊；点地面、点电脑、点房间均可导航，右下角小地图跳站。支持深链 `?station=S3`（S1 走廊电视 / S3 机房 / S4 DR / S5 检验科 / S7 体检中心）。
- **`/studio3d`**：早期的 3D 实验路由，保留兼容。

## 快速开始

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 静态导出 → out/
```

`out/` 为纯静态产物（`output: 'export'`），可直接部署到 Cloudflare Pages 免费层。

## 技术栈

Next.js 16（App Router · 静态导出 · Turbopack）· React 19 · TypeScript · Tailwind CSS 4 + Litefy UI · three + @react-three/fiber（只在 `/studio` 的 chunk 里）。

## 目录

```
app/page.tsx                  # 技术集主页（SSG）
app/site.css                  # 主页样式入口：Tailwind + Litefy（base.css → minimal/index.css）
components/site/              # 主页区块：Header / Section / CorridorMap / WorkCard / Timeline / Stack / Footer
ui/litefy/                    # Litefy UI 源码分发：components / skins / styles / utils（由 CLI 维护）
litefy.json                   # Litefy 安装清单与路径（components/services/skins/styles/utils）
content/shelf.ts              # 主页编排：五个房间、构建轨迹、技术栈、关于本站
content/site.ts               # 站点级信息（只保留可公开的技术画像）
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
2. **品牌色作用域**：`data-brand="indigo"` 必须挂在 `<html>` 上。Litefy 在 `:root` 里把 `--color-primary` 解析成 `var(--primary)`，挂在页面包裹层不会影响 `bg-primary`。

## 内容边界

- 主页与展厅都不含姓名、邮箱、微信、雇主、客户与经历年表。
- 无统计埋点、无第三方追踪、无登录；页面在构建期生成，访问时不向分析服务发请求。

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

# CodeCorridor

双模式个人技术作品集：**标准简历版 `/`**（信息完整主载体）+ **2.5D 等距展厅 `/studio`**（主候选）+ **3D 展厅 `/studio3d`**（对比候选），两版并存供对比后二选一（取舍分析见 `docs/05`；2D 俯视版已移除，其地图职责由 3D 展厅右下角小地图承担）。

> 蓝图与设计文档见 `docs/00~05`：总览 / 标准版 / 3D 展厅 / 浮层与内容 / 技术架构 / 版本对比。
> 当前状态：**骨架完成**——双展厅全链路可跑通，业务内容均为占位。

## 快速开始

```bash
npm install
npm run dev      # 开发：http://localhost:3000
npm run build    # 静态导出 → out/
```

`out/` 为纯静态产物（`output: 'export'`），可直接部署 Cloudflare Pages 免费层（无需适配器）。

## 技术栈

Next.js 16（App Router · 静态导出）· React 19 · TypeScript · 全局 CSS（token 化）。
2.5D 展厅零第三方依赖；three + @react-three/fiber + drei 仅在 `/studio3d` 独立 chunk，`/` 与 `/studio` 首屏均不含 three（已验证）。

## 目录

```
app/                    # 路由：/ · /studio（2.5D 主候选） · /studio3d（3D 对比）
content/                # 单一数据源（蓝图 04.3）：projects / site / hotspots（热点元数据）
                        #   stations（2.5D 站位）/ stations3d + hotspots3d（3D 几何补充）
components/resume/      # 标准版区块（Nav/Hero/Skills/Projects/Experience/Contact/StudioCTA）
components/studio/      # 2.5D 展厅：IsoStudioApp + iso.ts + IsoPlan（等距沙盘）/ hud（含 MiniMap）/ overlay
components/studio3d/    # 3D 展厅：Studio3DApp / Scene + scene 场景（toon 卡通）/ 热点
lib/capability.ts       # 能力预检（CTA 与两版展厅首帧共用）
public/assets/          # 资产占位（GLB/录屏/poster 清单见 04.5，当前为空）
```

## 已实现（骨架）

- 标准版全部区块 + 文案结构（个人信息占位），锚点与浮层互通；CTA 提供 3D 对比入口
- **2.5D 等距展厅（主候选）**：SVG 等距沙盘（菱形底板 + 全高背墙/矮墙前景 + 立体道具），站位驱动平移缩放镜头，CSS 动画
- **3D 展厅**：走廊 + 3 独立房间（明亮卡通风：toon 三阶色阶）白盒场景，定点轨道相机（站位阻尼飞行 + 限幅环绕/缩放，无 WASD）
- 站位/热点数据全部在 `content/`，两版共用 S0~S6 站位 id 与热点元数据；已访问 ✓；两版布局已定稿对齐（走廊中段 Litefy UI · 机房西 / PACS·DR 中 / LIS 东）
- 3D 版导航：右下角小地图（只标注走廊/机房/DR室/检验科四区域，站位点点击飞行，当前站位脉冲高亮、已访问绿点）+ 站位历史栈返回（按钮 / Backspace 键）；2.5D 为底部导航条；HUD 顶部仅「返回简历版」
- HTML 浮层：iframe 型（Litefy）与内容型（ops-web/LIS/PACS）占位 + 小浮层卡；ESC/遮罩/按钮三通道关闭
- 能力预检与降级：3D 无 WebGL → 降级页（可转 2.5D）；网络/内存为提示性参考
- 3D 氛围动画：离心机自转、检查床升降、机柜 LED 轮闪、电视 Litefy 轮播（CanvasTexture 占位）

## 占位清单（下一步填充）

| 项 | 位置 |
| --- | --- |
| 姓名 / 经历 / 联系方式 | `content/site.ts` |
| 四个项目文案与链接（GitHub） | `content/projects.ts` |
| 浮层真实内容（概览/架构图/代码分片/难点/录屏） | 蓝图 `03` → `components/studio/overlay/` |
| 四段录屏 + poster（脱敏） | 2D/2.5D：替换平面图屏幕占位；3D：替换 `Screen` 占位为 `useVideoTexture` |
| 关键道具低模 GLB（仅 3D 版需要） | `public/assets/glb`（清单 `04.5.1`） |
| litefy.top iframe 实测（X-Frame-Options） | 上线前验证，决定浮层主路径 |
| 双版本对比定稿 | 按 `docs/05` 收尾清单三选一 |

## 降级路径

2D / 2.5D 展厅无硬性环境要求；3D 无 WebGL → 降级视图（可转 2.5D 或回简历版）。完整内容始终在标准版（蓝图 04.6）。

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

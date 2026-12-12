# AI 交接文档 · 作品浮层与体检中心（2026-12-12 会话产出）

> 本文档是给下一位 AI 协作者的交接说明：记录本会话完成的全部工作、必须遵守的约定、已踩过的坑与剩余待办。
> 接手前先读：项目根 `AGENTS.md`、`docs/studio-blueprint.md`（沙盘唯一权威蓝图）、`docs/works-data-blueprint.md`（作品数据层唯一权威蓝图）。冲突时以蓝图为准，先改文档再改代码。

---

## 1. 项目全景

| 仓库 | 路径 | 角色 |
|---|---|---|
| techfolio | `D:/Project/techfolio` | 简历作品集主站（本仓库，所有展示层工作都在这里） |
| hip-server | `D:/Project/hip-server` | Go 后端私有仓库（**摘录数据源，不进作品集仓库**）：`dicom-server`(PACS) / `lis-service`(LIS) / `AppServer`(含体检域+DSL) / `ops` |
| litefy | `D:/Project/litefy` | 用户自研 UI 库，文档站 litefy.top（外链，不进作品集代码） |

> ⚠️ 目录结构注意：techfolio 和 hip-server 都曾是嵌套目录（`techfolio/techfolio`），现已拍平上移一层。**以本文档路径为准，别按旧会话记忆找文件。**

**techfolio 技术栈**：Next.js 16（App Router · `output: 'export'` 纯静态导出）· React 19 · TypeScript · 全局 CSS token 化（`app/globals.css`）。路由：`/` 简历主站、`/studio` 3D 沙盘（主候选）、`/studio3d` 旧 3D 走廊（对比候选，仅重定向）。

**作品矩阵（5 个）**：litefy（走廊电视）· ops-web（机房 room1）· PACS（DR室 room2）· LIS（检验科 room3）· 体检中心（room4，本会话新增）。`ProjectId = 'litefy' | 'ops-web' | 'lis' | 'pacs' | 'checkup'`。

## 2. 方案决策记录（已定，不要推翻重来）

1. **后端先上架，web 页面暂缓**：所有前端（hip-client）将来用 litefy 重写，现在做展示版是浪费；后端数据不依赖 litefy，先行落地。
2. **hip-client 双形态约定**（将来重写时执行，现未开始）：第一天就带 `PlatformBridge` 接口层（Tauri invoke 实现 + web mock 实现）、Vite `base` 可配（`/demos/hip-client/`）、`VITE_DEMO_MODE` 开关。demo 构建产物放 techfolio `public/demos/`，同域 iframe 加载，无需 postMessage。
3. **节点图/代码高亮用第三方库**（用户拍板）：关系图引擎非 litefy 短期范围 → React Flow（@xyflow/react 13.1.0）+ Shiki（4.6.1）。组件只消费数据契约，litefy 关系图就绪后可原数据替换。
4. **Shiki 构建期执行**：`app/studio/page.tsx`（async RSC）构建期把全部分片高亮成 HTML，经 `FlowCodeContext` 注入 client。**Shiki 不进 client bundle、运行时零请求**——这是纯静态导出的硬约束，别改成运行时高亮。
5. **脱敏策略**（用户确认）：可贴改写后的原代码；硬性清除内网 IP/DSN/账号/医院名；厂商与设备型号泛化（MindRay→「部分厂商设备」、具体村数→「各村居」）；隐私亮点写进 note（PID 只记日志、落盘按日期+患者名组织）。
6. **体检项目信息架构**（用户确认）：独立第 5 作品「体检中心」（不是公卫科），服务端 = AppServer 内 exam/his/lis/resident 域模块，客户端 = hip-client 体检模块。
7. **浮层双 tab 语义**：「项目代码」= 流程图+代码分片（前后端都算项目代码，前端 ts/tsx 分片将来挂客户端节点）；「客户端预览」= hip-client demo/录屏（服务端无界面可预览，预览归客户端）。

## 3. 已完成工作明细

### 3.1 数据层（全部已验证）
- `content/works/types.ts` — 类型唯一出处：`WorkFlow` / `FlowNode`(含 `pos` 显式坐标) / `CodeSlice`(`lang: 'go'|'ts'|'tsx'`) / `ClientPreview`。边 `side?: 'up'|'down'|'v'` 决定 handle 通道。
- `content/works/pacs.ts` — 4 节点（HIS→影像服务器↔DR设备，工作站垂直挂下）/ 4 边 / 7 分片（排期查询、C-FIND 处理、identifier 编码、PDU 层分发、DIMSE 层分发、C-STORE 校验、原子落盘）。
- `content/works/lis.ts` — 3 节点（检验设备↔采集服务，检验工作站垂直挂下）/ 3 边 / 8 分片（TCP 读循环、MLLP 切帧、行模式兜底、HL7 解析、分发+ACK 决策、标准 handler、ACK 报文构造、事务幂等入库）。**库内嵌在服务节点**（不单列 store 节点），HIS 不在 LIS 链路里。
- `content/works/checkup.ts` — 4 节点（商用 HIS ←客户端中转— AppServer 体检域 ←共享 PG 直读— LIS 采集服务；体检工作站垂直挂下）/ 3 边 / 7 分片（HIS 明细中转同步、居民档案中转、DSL 构建查询、体检联查、人工匹配、未体检差集、HIS 统计上报）。亮点：HIS 客户端中转（浏览器加密库所致）、自研查询 DSL（字段白名单+参数化+嵌套限深）。
- `content/works/index.ts` — `WORK_FLOWS: Record<ProjectId, WorkFlow | undefined>` 汇总出口；ops-web / litefy 为 undefined（槽位已留）。
- `content/projects.ts` — checkup 已注册（room4 类型已扩展，themeColor `#f59e0b` 琥珀橙）；PACS/LIS 的 overlaySections 改为「项目代码（流程图…）」+「客户端预览（hip-client demo · 占位）」；LIS 的 flow 轮播文案已改为「工作站直查」（去掉 HIS 同步）。

### 3.2 浮层组件（components/works/）
- `WorkFlowDetail.tsx` — 浮层壳：双 mode tab（项目代码 / 客户端预览）+ 头部（标题/摘要/stack 标签）+ 左画布右面板。clientPreview.status='pending' 渲染占位卡（含 plan 文案）；将来 'demo'→iframe、'video'→video 标签。
- `FlowCanvas.tsx` — React Flow 画布。**布局：pos 显式坐标优先（数据手工摆位），无 pos 落蛇形兜底**；viewport 手动计算（勿改回 fitView，见 §5 坑 3）+ ResizeObserver；双通道 handle（up=28% / down=72% / v=底出顶进）；反向回程边渲染时对调 source/target（无箭头，视觉一致，防 smoothstep 绕行出画布）；`.light` 容器类固定浅色主题。
- `CodePanel.tsx` — 分片 tab 切换 + 来源/行区间 + note 踩坑黄条；HTML 经 Context 读取（sliceKey 约定 `${projectId}:${nodeId}#${index}`）。
- `FlowCodeContext.tsx` — 注入通道（Provider 在 page.tsx RSC 里包 StudioShell）。
- `lib/flow-highlight.ts` — 构建期高亮（单分片失败降级 `<pre>` 不阻塞构建）；**lang 已参数化，前端 ts/tsx 分片零改动支持**。
- `app/studio/page.tsx`（async RSC）+ `app/studio/StudioShell.tsx`（client 壳，dynamicImport 关 SSR）。
- `components/studio/overlay/ProjectScreen.tsx` — 电脑屏幕轮播，新增「项目代码 ↘」按钮（仅 `WORK_FLOWS[project.id]` 存在时显示）→ 打开 WorkFlowDetail。
- `app/globals.css` — `.wf-*` 全套样式（浮层/tab/节点/边 label 兜底/预览占位卡）。

### 3.3 3D 沙盘第 4 间房「体检中心」（本会话最后完成）
世界坐标向东扩建 8m：**620px → 786px（39.3m）**，体检中心 x 31.4–39m。
- `Building.tsx` — 外墙/底板/走廊东移、出口门 x39.15、检验科↔体检中心全高隔墙（x31.0–31.4）、北墙门洞 34.0–35.8 + 木门 + 门楣、地坪字「体检中心 · 公卫体检」、RoomFloor 橙色 `#fdf0da`（可点）。
- `Furniture.tsx` — 候检椅四把联排（x32.2 起，靠北墙）、导检台、体检工作站（Workstation 组件，accent `#f59e0b`，items：HIS 档案/明细中转 · 检验报告人工匹配 · 体检联查/报告打印），挂在 `station-checkup` 热点上。
- `content/stations.ts` — `StationId` 加 `'S7'`（label「体检中心 · 公卫体检」view x704,y135,zoom2.3）；S6 结语东移 x760。
- `content/hotspots.ts` — `door4`（走廊门洞）+ `station-checkup`（overlay:'checkup'）热点；`end` 出口热点东移 x766。
- `world.ts` — `ZoneId` 加 `'S7'`（遮挡采样点 3 个）。
- `MiniMap.tsx` — ROOMS 加第 4 间（x628,w152）、DOORS 加 698、viewBox/容器加宽。
- `Scene.tsx` — 平行光 shadow-camera 范围扩大（±34/±30）。
- `docs/studio-blueprint.md` §2 — 世界坐标表已更新（含体检中心行与门洞）。

### 3.4 蓝图同步（规矩：蓝图与实现同次提交）
- `docs/works-data-blueprint.md` — §4 节点设计原则（节点=系统角色、边=协议交互、实现细节=分片 tab）、§6 浮层接线现状（双 tab、手动 viewport、React Flow/Shiki 选型理由）。
- ⚠️ **git 尚未提交**：本会话全部工作（数据层+组件+沙盘扩建）都在工作区未提交状态（仓库仅一个初始 commit）。接手后第一件事建议与用户确认提交切分（可按 §3 的三个批次分 commit）。

## 4. 必须遵守的约定

1. **蓝图优先**：改沙盘外观先对照 `studio-blueprint.md`；改数据层先对照 `works-data-blueprint.md`；冲突先改文档再改代码。
2. **组件不硬编码流程数据**：只消费 `content/works/index.ts` 的 `WORK_FLOWS`。
3. **摘录规范**：hip-server 保持私有身份，只作摘录来源；分片函数体级精选（约 60 行上限）、`lines` 标注原文件行区间；语句结构与语义不得改动。
4. **脱敏终检**：上架前 `grep -rniE "mindray|迈瑞|192\.168|postgres://|password"` 于 `content/works/` + `content/projects.ts`，零命中为准；新增敏感词（如村名、真实人数）一并纳入。
5. **节点摆位用 pos 手工坐标**：主链路一行（x 0/480/960），下游节点垂直挂父节点正下方（y 300，side:'v'）；新增作品照此节奏。
6. **Next.js 16 有破坏性变更**：写代码前查 `node_modules/next/dist/docs/`（AGENTS.md 的 nextjs-agent-rules 要求）。
7. **禁止自创名词**：新术语先登记 hip-server 的术语表（那边 AGENTS.md 规矩）；techfolio 文档用列表不用表格（蓝图表格外）。

## 5. 踩坑记录（别重复踩）

1. **React Flow v13**：无 `colorMode` prop（TS 会报错）；浅色主题用 `.light` 容器类（默认跟随系统，headless 下渲染成暗色）；`@xyflow/react/dist/style.css` 必须引入。
2. **fitView 竞态**：部分节点 DOM 测量未完成时 fitView 按已测节点算视口 → 节点跑到视野外 + 边画成断线。**已用手动 viewport 计算 + ResizeObserver 修复，别改回 fitView**。
3. **smoothstep 反向边绕行**：源在目标右侧的边会绕出画布边缘成断线——渲染时对调 source/target（代码有注释）。
4. **React Fast Refresh 多轮 HMR 后可能混合新旧模块**（组件新、数据旧）：表现为「改了还是旧样子/节点丢失」。先让用户硬刷新（Ctrl+Shift+R）再排查代码。生产构建不受影响。
5. **hydration 不匹配**：测试页读 `window.location.search` 必须 mount 后读（SSR 渲染空内容），否则 dev overlay 报 1 Issue。
6. **puppeteer 原生 dispatchEvent 不触发 React 合成点击**（R3F 场景点击无效）：用 `page.mouse.click(x, y)` 屏幕坐标点击；沙盘无小地图（navMode='none'，蓝图原则不加屏幕控件），自动化用场景暴露的 `window.__studioControls` 移相机（Scene.tsx 里，验证辅助）。
7. **npx tsc 会拉错包**（没装 typescript 全局）：用 `node_modules/.bin/tsc --noEmit`。
8. **dev server 常开**：用户自己跑着 `localhost:3000`（HMR 生效，改完 sleep 几秒再验证）；自动化验证别抢端口、别 taskkill 用户的进程。
9. **目录曾拍平**：旧会话/旧文档里的 `techfolio/techfolio`、`hip-server/hip-server` 路径已失效。

## 6. 验证流水线（每次改动后按序执行）

```bash
cd D:/Project/techfolio
node_modules/.bin/tsc --noEmit        # 类型
npm run build                          # 静态导出（out/）
# 敏感词终检（上架数据时）
grep -rniE "mindray|迈瑞|17 村|192\.168|postgres://|password" content/works/ content/projects.ts
# 3D/浮层视觉验证：puppeteer-core + 系统 Edge
#   Edge 路径 C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe
#   建议在 $TEMP 下建临时目录装 puppeteer-core（勿污染项目依赖），验证后删除
#   静态产物探活：python -m http.server 8321 --directory out
```

真动线（已全通，回归时复验）：`/studio` → 点房间地板/工作站 → ProjectScreen 电脑屏幕 → 「项目代码 ↘」→ WorkFlowDetail → 点节点切分片 / 切「客户端预览」tab。

## 7. 待办清单（按优先级）

1. **git 提交**：与用户确认切分方案后提交（三个自然批次：数据层 / 浮层组件 / 沙盘扩建+体检中心）。⚠️ 提交信息写 why（hip-server AGENTS.md 规矩，techfolio 同风格）。
2. **ops-web 流程数据**：`content/works/ops-web.ts`（`WORK_FLOWS['ops-web']` 槽位已留）。素材在 `hip-server/ops/`（SNMP 网络设备监控链路），照 checkup.ts 模式：节点=系统角色、pos 摆位、分片带踩坑 note、敏感词终检。
3. **录屏素材**：各作品脱敏录屏 → 3D 沙盘电脑屏幕贴图（`components/studio3d/scene/screens.ts` 一带）+ ProjectScreen 的「演示录屏（占位）」区块。
4. **litefy 重写 hip-client**（等 litefy 升级完成，用户主导）：按 §2.2 的 bridge/mock 约定；完成后 web demo 进 `public/demos/`，`clientPreview.status` 升级 `'demo'`。
5. **litefy.top X-Frame-Options 实测**：允许 iframe 则 litefy 浮层走内嵌，否则「预览图 + 新窗口打开」。
6. **双展厅对比定稿**：`/studio3d` 旧路由的最终处置（README 说二选一后删除）。
7. （低优）PACS/LIS/体检中心的「客户端预览」descrip 里提到 hip-client 与 LIS 共享客户端底座——重写时确认。

## 8. 用户偏好（沟通与协作）

- 用户是项目作者，懂技术、决策快；方案讨论时给对比表+推荐项，关键分歧用选项问，不要替用户拍板命名/结构类决策。
- 用户会自己 git commit、自己开着 dev server；别代劳提交、别占用 3000 端口。
- 语气可以自然亲近，但交付必须验证过再说完成：tsc → build → puppeteer 截图/断言是本会话的标准动作，保持。
- 用户多次强调「先讨论方案再动手」：大改动先出方案小节，用户点头再施工。

内容由AI生成

---
AIGC:
  Label: "1"
  ContentProducer: 001191340100MA8QP9WJ5400000
  ProduceID: efe33178-aa49-48ef-9cf1-5372bc380cf4:1c20d09e-c431-419a-8d8f-6e88c6215a09
  ReservedCode1: ""
  ContentPropagator: 001191340100MA8QP9WJ5400000
  PropagateID: efe33178-aa49-48ef-9cf1-5372bc380cf4:1c20d09e-c431-419a-8d8f-6e88c6215a09
  ReservedCode2: ""
---

# 后端作品数据层蓝图（PACS / LIS / ops-web 流程图与脱敏代码分片）

> 本文档是 `content/works/` 数据层的唯一权威蓝图：流程图节点、脱敏代码分片、浮层接线契约。
> 范围：仅后端展示数据（hip-server 私有仓库的脱敏摘录）；Web demo（Tauri → Litefy 重写）与浮层组件另期实现，本期只落数据。
> 冲突时先改本文档再改数据。

## 1. 定位

- 四作品分工：litefy 走 iframe 外链；ops-web / LIS / PACS / checkup 为内容型浮层，「后端流程」由本层数据驱动。
- 后端代码无法直接可视化：以「流程图节点 + 节点点击 → 脱敏代码分片」的方式展示，每个节点是一个可讲的工程决策。
- 前端展示与后端展示同属一个作品浮层（前端 = 页面演示，后端 = 流程 + 代码），hip-client 不作为独立作品存在。
- handoff-web（交接板）是 8090 独立部署的第二项目，挂在 ops-web 详情浮层的独立 tab 组（总览 / 工单页），不进 PROJECTS / WORK_FLOWS 主索引；它的「总览」与其余作品同款（节点图 + 代码面板），数据见 `handoff.ts`。关系图口径：**前端 AI ↔ 工单库（AppServer + DB）↔ 后端 AI**——两侧 AI 不直连，各自经 `/api/handoff/*` 把工单写进同一数据库、再从库里读，即「客户端开发 <-> 数据库 <-> 服务器开发」。
- 数据与组件分离：本层数据先行落地；浮层组件（节点图 + 代码面板）后补时零改动消费本层。

## 2. 目录与文件

- `content/works/types.ts` —— 数据类型唯一出处（`WorkFlow` / `FlowNode` / `CodeSlice` / `ClientPreview`）。
- `content/works/pacs.ts` —— PACS 后端流程数据（WorkList / C-STORE 链路）+ 客户端预览元数据。
- `content/works/lis.ts` —— LIS 后端流程数据（MLLP / HL7 链路）+ 客户端预览元数据。
- `content/works/opsweb.ts` —— ops-web 流程数据：AppServer 运维域 go 分片（SNMP 采集 / 轮询 / syslog / 台账）+ ops-web 前端 tsx 分片（挂在客户端节点）+ 客户端预览元数据。
- `content/works/checkup.ts` —— 体检中心流程数据（HIS 客户端中转 / LIS 共享 PG 直读 / 体检联查）+ 客户端预览元数据。
- `content/works/handoff.ts` —— 交接板 handoff-web 流程数据（前端 AI / 工单库 / 后端 AI 三节点 + /api/handoff go 分片），独立导出、不占 `WORK_FLOWS` 索引。
- `content/works/index.ts` —— 按 `ProjectId` 汇总导出 `WORK_FLOWS`（主作品），另外单独导出 `HANDOFF_FLOW`（ops-web 详情内的第二项目）。
- 数据源仓库：hip-server（私有，不进作品集仓库）；摘录必须经脱敏改写后入库，禁止直贴原文件。

## 3. 数据模型契约（浮层组件按此消费）

- `WorkFlow`：`projectId`（`ProjectId` 或 `handoff-web`）/ `title` / `summary` / `stack`（后端技术要点标签）/ `nodes` / `edges` / `clientPreview?`。
- `CodeSlice.lang`：`go` = 服务端分片；`ts` / `tsx` = 客户端（hip-client）分片，挂在客户端节点（如工作站浏览）上——前端代码属于「项目代码」tab，不另立后端名义。
- `WorkFlow.clientPreview`：客户端预览元数据（`title` / `desc` / `status: pending | demo | video` / `plan?`）——服务端无界面可预览，客户端 demo / 录屏按此字段渲染（pending 渲染占位卡）。
- `FlowNode`：`id`、`label`、`kind`（`external` = 外部系统、`service` = 自研服务、`store` = 存储）、`desc`（一句话职责）、`slices?`（代码分片；external 节点不挂）。
- `CodeSlice`：`title`（代码面板标签）、`source`（hip-server 内相对路径）、`lines`（原文件行区间，保证可溯源）、`lang`、`code`（脱敏改写后的代码）、`note?`（踩坑与阅读指引）。
- `edges`：`from` / `to` / `label`（沿边文案，讲数据如何流动）。

## 4. 节点设计原则与摘录规范

- **节点 = 系统角色**（HIS / 设备 / 服务器 / 存储 / 客户端），主链路忠实于系统拓扑；**边 = 系统间协议交互**，label 简短（协议名 + 一句话，如「HTTP · 检查申请单」），去程与回程各自一条边（往返形成上下双线）。
- server 内部实现（协议路由 / 校验 / 落盘策略等）**不拆节点**，全部收进对应服务节点的分片 tab（每节点 5~8 个，title 用短名如「排期查询」「原子落盘」，顺序即链路顺序）。
- 摘录只取流程关键路径：单分片以约 60 行为上限。
- 分片为函数体级精选，不搬整个文件；import、重复日志行可省略，省略处以注释行标明；语句结构与语义不得改动（可改写注释措辞与命名无关的表述）。
- `lines` 标注原文件行区间；原仓库更新后重新摘录同步。

## 5. 脱敏规范

- 硬性清除：内网 IP / 域名 / DSN / 账号密钥 / 医院与机构名 / 患者数据（上架前 grep 终检，零命中为准）。
- 泛化改写：具体厂商与设备型号（如 MindRay、具体设备型号）在摘录文本中一律泛化为「部分厂商设备 / 部分设备」；作品文案层只描述「适配多款主流设备」。
- 保留：协议常量、SOP Class UID、公开标准（DICOM / HL7 / MLLP / LOINC）与通用工程决策——这些是能力证明，不是敏感信息。
- 隐私设计亮点直接写进 `note`：LIS 收到 PID 段只记日志不解析（患者信息不从设备来）、DICOM 落盘仅按检查日期与患者名组织路径。

## 6. 浮层接线（已实现）

- 选型：节点图用第三方库 React Flow（@xyflow/react）+ 代码高亮用 Shiki——关系图引擎非 litefy 短期范围，第三方库仅做展示层，数据契约不变，litefy 关系图就绪后可原数据替换。
- 高亮策略：`app/studio/page.tsx`（RSC）构建期调用 `lib/flow-highlight.ts` 的 `buildFlowCodeHtml()`，遍历 `WORK_FLOWS` + `HANDOFF_FLOW`，全部片段预渲染为 HTML，经 `FlowCodeContext` 注入 client；Shiki 不进 client bundle，静态导出零请求。分片 key 仍为 `${projectId}:${nodeId}#${idx}`，handoff 的 `projectId=handoff-web` 与主作品天然隔离。
- 组件：`components/works/`（WorkFlowDetail 浮层壳 / FlowCanvas 节点图 / CodePanel 面板 / FlowCodeContext 注入通道）。
- 动线：ProjectScreen（电脑屏幕）出现「项目代码 ↘」按钮（仅 WORK_FLOWS 有数据的项目）→ 打开 WorkFlowDetail；ESC 只关详情浮层（capture 拦截），再按才关屏幕。
- 浮层双 tab：「项目代码」（FlowCanvas + CodePanel，含服务端 go 分片与将来挂在客户端节点上的 ts/tsx 前端分片）／「客户端预览」（按 clientPreview.status 渲染：pending 占位卡 → demo / video 后补）；服务端无界面可预览，预览归客户端。
- 节点图布局：节点带 `pos` 显式坐标（拓扑结构手工可控：主链路一行 + 下游节点垂直挂在父节点正下方，side 'v' 底出顶进），无 pos 落蛇形兕底；viewport 手动计算（坐标/尺寸确定，不依赖 DOM 测量，避免 fitView 竞态致断线/节点丢失）；边 label 深色加粗 + 不透明白底描边（CSS 兜底 `.react-flow__edge-text`）。反向回程边渲染时对调 source/target 防 smoothstep 绕行。
- `projects.ts` 的 `overlaySections` 已同步：PACS / LIS 含「后端流程与代码分片（节点图 · 点击看脱敏代码）」。
- 组件只依赖 `content/works/index.ts` 的 `WORK_FLOWS`，不得在组件内硬编码流程数据。

## 7. 验证流水线

- `npx tsc --noEmit`（`content/**/*.ts` 在 tsconfig include 内）。
- 脱敏终检：在 techfolio 根对 `content/works/` grep：IP 段、DSN、MindRay/迈瑞、医院等关键词零命中。

内容由AI生成

---
AIGC:
  Label: "1"
  ContentProducer: 001191340100MA8QP9WJ5400000
  ProduceID: 5983fb29-40f9-45f5-9ec3-43fe850bcd6c:b11b5ae1-380d-442b-8195-e28f9ac62927
  ReservedCode1: ""
  ContentPropagator: 001191340100MA8QP9WJ5400000
  PropagateID: 5983fb29-40f9-45f5-9ec3-43fe850bcd6c:b11b5ae1-380d-442b-8195-e28f9ac62927
  ReservedCode2: ""
---

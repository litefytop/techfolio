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

## 7. 客户端 Demo：PACS / LIS / 公卫体检工作台移植（已实现）

- 范围：把 hip-client（`D:\Project\hip-client`）的影像工作台（`src/app/imaging` + `src/app/viewer`）、LIS 工作台（`src/app/lis`）与公卫体检模块（`packages/public-health`：`checkup` + `chis` + `stats`）移植为 Techfolio 详情浮层的「在线演示」tab。
- 选型：沿用 OpsWebPreview 的**纯前端 mock 组件**模式（固定 1280×800 `BrowserFrame`，徽标「演示数据 · Mock」），不走独立 Vite 构建 + iframe——不引入第二套构建链，交互状态只写组件内 state。
- 文件：
  - `components/works/hip-ui.tsx`：临床工作台共享件（`HipShell` 侧栏外壳 / `HipModal` / `HipPager` / `HipChip` / `useHipToast` / `MockXray` SVG 示意片：按检查部位分胸部正位 / 腰椎正位 / 膝关节正位 / 腹部立位 / 踝关节正位五种形态，`xrayKindOf(bodyPart)` 映射）。
  - `components/works/PacsPreview.tsx`：Worklist（发送 Worklist → 写入排期）、排期管理（补标完成 / 取消）、报告列表（待书写队列）、影像诊断（检查信息可修正 + 关联影像 + 影像表现 / 诊断意见 + 阳性判定 + 个人·公共模板 + draft → submitted → reviewed 状态流转 + 打印报告（打印弹窗：选模板 → 真实变量编译渲染））、审核列表（筛选 / 打开 / 通过）、打印模板（模板列表 + A4 模板设计器：文字 / 信息行 / 图片 / 分隔线元素按「页边距内缘」绝对定位，可插入 / 删除 / 撤回 / 调属性 / 预览；文字与信息行写成 `{{key}}` 映射变量，变量字典 `REPORT_VARIABLES` 13 项；画布与预览只显示变量 key，不写示例文字，打印弹窗选模板后由 `buildReportVariables` 用报告真实数据编译，画布 / 预览 / 打印共用 `PrintPaper` 同一渲染路径）、DICOM 阅片器（工具栏调窗/缩放/测量/角度/范围/旋转/反色/翻转/患者信息/复位、序列缩略图、AI 辅助：选片 → 分析中 → 所见/病灶/相似病例四路检索/载入对照/采信/否定/采纳；AI 演示结果按检查部位分组 `AI_BY_KIND`，病灶框坐标与对应示意片一致，单张影像的检查病灶统一落在唯一帧）。
  - `components/works/LisPreview.tsx`：关联报告（报告编号/样本号/设备筛选 + 报告明细 + 删除确认 + 关联患者弹窗（门诊医嘱 / 体检登记双队列）→ 关联成功弹出报告单可打印）、手工登记（血常规/尿常规/生化模板 + HIS 医嘱填充 / 体检名单导入 + 枚举下拉 + 实时 ↑↓ 提示 + 报告预览 → 打印 / 提交）、历史（患者列表 → 历史报告弹窗 → 补打）、模板编辑（镜像 hip-client `template-editor`：模板 / 基本信息 / 信息列 / 项目 / 明细列 五个页签 + 右侧实时预览与缩放 —— 模板列表（内置 / 已覆盖 / 自定义，新建 / 保存 / 删除恢复内置）、基本信息（名称 / 版式 双栏·单栏 / 标题 / 机构水印 / 检验科电话 / 行数 · 间距滑杆 / 标题·信息列·明细三档字号 / 字体 / 水印开关与透明度）、信息列表头·表尾变量格（显示文字 / 数据字段 / 宽度 mm）、检验项目（从字典添加 / 上下移 / 移除）、明细列（排列位置 / 表头文字 / 数据映射 / 列宽 mm / 对齐）、打印预览弹窗与溢出提示）、项目字典（LOINC 字段筛选 / 添加 / 编辑 / 删除，支持 `3.5–9.5` `＜5.2` `＞1.0` 参考范围写法）。检验报告单按 **A5 横向（210×148mm，5mm 内边距，白纸黑字）** 排版，镜像 hip-client `src/app/lis/print`（`Paper` / `PrintTemplateDef` / `TemplateSheet` / `LabReportPaper`）：内置模板 血常规（双栏 · 26 项 · 每栏 13 行）/ 生化（单栏 · 12 项 · 每页 8 行，两页）/ 尿常规（双栏 · 14 项 · 每栏 7 行）；标题 → 表头变量格（`patient_name` / `visit_id` / `sample_source` 等 12 格）→ 明细表（按 `bodyColumns` 列宽 mm 排 grid，双栏左右分栏，不足 `rowsPerPage` 用空行补齐，提示列单独显示 ↑↓ 否则内联在结果后）→ 免责声明电话行 → 表尾变量格（`apply_doctor` / `collector` 等 6 格），按 `rowsPerPage` 自动分页、每页独立旋转水印；关联预览 / 手工预览 / 模板编辑预览 / 打印预览共用 `LabReportPaper` 同一渲染路径，打印时按项目编码重叠度 `matchLabTemplate` 自动选模板并注入真实报告变量。
  - `components/works/checkup/data.ts`：公卫体检 Demo 的纯 TS 数据层——区域网格（8 个编造村名）、居民档案（`990000` 占位身份证）、体检记录（`check_date → health_check → summary / print_count`，`status: registered | completed | cancelled`）、体检报告（3 种形态：正常 / 血压偏高+脂肪肝 / 血糖偏高+超重）、检验结果（血常规 + 生化 + 尿常规，含 H/L 提示）、异常清单收口 `collectAbnormalItems`、模拟 AI 体检总结 `buildMockSummaryReply`、统计快照（各村应体检老人数 + 2022–2026 已体检序列 `ratesOf` / `trendOf`）与模拟 AI 年度报告 `buildMockAnnualReport`。
  - `components/works/checkup/SummaryRichText.tsx`：体检总结 / AI 报告富文本渲染（移植 `summary-format.tsx`：纯文本按行分段；Markdown 标题 / 列表 / 加粗 / 行内代码；HTML 走 `DOMParser` + 标签白名单转 React 节点，不写 innerHTML）。
  - `components/works/checkup/ReportBook.tsx`：打印报告弹层 `ExamPrintDialog`（左栏总结编辑 + 右栏 A4 210×297mm 整册预览，按视口自适应缩放、单页切换）——左侧 `SummaryEditor` 「输入」页签（异常结果 chips + 手写总结 + 确定保存）/「智能汇总」页签（对话 + 模拟流式生成 + 停止生成 + 「插入总结」定位到总结页）；右侧册页：封面（机构 / 图标 / 姓名·身份证·手机·体检日期 / 电话地址）→ 医院介绍 → 健康体检表（一般状况 / 生活方式 / 脏器功能 / 查体 / 辅助检查 / 健康指导，选项字典 `EXAM_OPTIONS` 镜像 `checkup-options.ts`）→ 检验报告单（血常规一页、生化+尿常规一页，仅 `hasLis` 记录出页）→ 彩色多普勒检查 / 心电图检查（粘贴处占位）→ 体检总结 → 健康教育尾页（按册页奇偶补 1 / 2 页，保证双面打印对齐，镜像 `counsel.tsx`）；顶栏「打印」保存总结并累加列表打印计数（不调 `window.print`），「关闭」保存总结。
  - `components/works/checkup/StatsView.tsx`：统计报表 `StatsView`——「体检趋势」（各村近三年柱状图，按体检活跃上升 / 下降 / 平稳三组，≥ ±3% 阈值、柱高按该村三年峰值归一，`VillageBars`）、「结构分析」（各村应体检 / 已体检分布环图 `Donut` + 体检缺口 / 占比差值正负条形 `SignedBarList`）、「AI 汇总」（`AiSummaryPanel`：默认年度分析要求 → 模拟流式生成 → 报告按「一、二、三、四」分节渲染，`[[CHART:elderly_pie | exam_pie | gap | share]]` 占位符内联为图表；支持停止生成、最后一条用户消息编辑重发、第 N 版报告 复制 / 导出 Word / 打印保存 PDF（后两者为演示 toast）、切年重开会话）；顶栏「从 HIS 更新」逐村模拟同步（8 村，完成后刷新「数据截至」）与年度切换。
  - `components/works/CheckupPreview.tsx`：公卫体检工作站主壳（`HipShell` 侧栏：健康体检 → 通知 / 关联报告 / 打印报告 / 体检历史；公共卫生服务 → 统计报表；用户「陈医生 · 公卫科 · 执业医师」），以 `records` state 模拟服务端体检记录表黑板接力——通知（未体检名单筛选 + 勾选登记当天日期 + 「同步数据」弹窗：按村 / 按身份证从 HIS 样例池同步）→ 关联报告（待关联列表 + 右侧关联抽屉选 HIS 体检报告回写体检编码并置 `hasLis` + 取消登记作废回通知）→ 打印报告（已关联列表：姓名/身份证/所属网格筛选 + 显示列多选 + 列排序 + 分页 + 打印（打开 `ExamPrintDialog`）/ 取消关联确认弹窗回关联报告）→ 体检历史（年份 + 网格筛选、列表 / 图表切换，按天汇总各村人数 chip、柱状图 + 环图）→ 统计报表（`StatsView`）。
- 接线：`ProjectDetail.tsx` 在 `mode === 'preview'` 且 `clientPreview.status === 'demo'` 时，`pacs` → `<PacsPreview />`（假地址 `http://hip.local/imaging/reports`），`lis` → `<LisPreview />`（`http://hip.local/lis/linked-report`），`checkup` → `<CheckupPreview />`（`http://hip.local/checkup/notice`）；其余项目仍渲染占位卡。样式集中在 `app/globals.css` 的「临床工作台 Demo」段（`.hip-*` / `.pacs-*` / `.lis-*` / `.chk-*`）。
- 数据：全部为组件内编造的泛化样例（患者、医生、报告、设备名、机构名「示例社区卫生服务中心」），不含任何真实患者、院内信息或 hip-client 原始数据；阅片影像为 SVG 示意片，`MockXray` 不读取 DICOM 文件，示意形态与报告「检查部位」对应。公卫体检 Demo 的机构为「示例社区卫生服务中心 / 示例街道健康路 1 号 / 0000-0000000」，村名为编造（东和村 / 西塘村 / 南溪村 / 北岭村 / 新丰村 / 石桥村 / 柳岸村 / 清河村），身份证号为 `990000` 前缀占位号，统计为固定快照。
- 同步：`content/works/pacs.ts` / `lis.ts` / `checkup.ts` 的 `clientPreview.status` 均已由 `pending` 改为 `demo`；`content/projects.ts` 的 `overlaySections` 与 LIS / 体检中心亮点文案已同步。

## 8. 验证流水线

- `npx tsc --noEmit`（`content/**/*.ts` 在 tsconfig include 内）。
- 脱敏终检：在 techfolio 根对 `content/works/` grep：IP 段、DSN、MindRay/迈瑞、医院等关键词零命中。
- 客户端 demo：`npm run build` 静态导出通过；打开 `/studio` → 点击 LIS / PACS / 体检中心电脑 → 「在线演示」tab 核对主链路（PACS：报告列表 → 写诊断 → 提交 → 审核列表 → 通过；阅片器 AI 分析；LIS：关联报告 → 关联患者 → 报告单；手工登记 → 预览 → 提交；体检中心：通知勾选登记 / 同步数据 → 关联报告打开抽屉关联 → 打印报告打开整册预览 + 智能汇总插入总结 + 打印计数 → 体检历史列表 / 图表 → 统计报表三页签 + AI 汇总流式生成）。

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

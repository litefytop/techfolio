// 四个项目 · 单一数据源（蓝图 04.3）
// 同一份数据供三处消费：标准版项目区 / HTML 浮层 / 3D 热点与房间导航。
// 当前为骨架阶段：正文全部占位，浮层内容区块标题按蓝图 03 结构列出，后续逐项填充。

import { LITEFY_BASE } from './site-config'

export type ProjectId = 'litefy' | 'ops-web' | 'lis' | 'pacs' | 'checkup'

export interface Project {
  id: ProjectId
  name: string
  tagline: string
  room: 'corridor-tv' | 'room1' | 'room2' | 'room3' | 'room4'
  roomLabel: string
  themeColor: string
  anchor: string // 标准版锚点（浮层「在标准版查看」跳转用）
  tags: string[]
  summary: string // 标准版摘要卡
  bullets: string[] // 标准版详情要点（占位/精简）
  overlayType: 'iframe' | 'content'
  overlaySections: string[] // 浮层将包含的区块标题（骨架占位说明）
  flow?: string[] // 电脑屏幕里播的业务链路（场景里不做实体图板）
  /** 浮层轮播的追加屏（如预研笔记），主页标准版不消费 */
  extra?: { kicker: string; title: string; text?: string; list?: string[] }[]
  links: { site?: string; github?: string; note?: string }
}

export const PROJECTS: Project[] = [
  {
    id: 'litefy',
    name: 'Litefy UI',
    tagline: '自研前端基础组件库 · 独立文档站 litefy.top 线上运行',
    room: 'corridor-tv',
    roomLabel: '走廊 · 报刊架',
    themeColor: '#8b7cff',
    anchor: 'litefy-ui',
    tags: ['组件库工程化', '80+ 组件', 'React + TypeScript', '文档站'],
    summary:
      '自研前端基础组件库（80+ 组件），独立站点 litefy.top，是本作品集中唯一有线上可访问文档站的项目；支撑 ops-web 与后续医疗 Web 预览页面，2026 年重构后发布线上演示。',
    bullets: [
      '演进：2023 年末参考 shadcn 思路起步，补足开箱即用、替代偏重的 Ant Design，仅在院内使用；2026 年整体重构并发布线上',
      '规模：80+ 组件，三套预设风格（极简扁平 / 新野 / 霓虹渐变），支持自定义色彩、阴影等样式参数',
      '差异化：Card、Paper、KBD 这类纯样式抽象为工具类样式 class，按需加载，避免多余组件包装、降低打包冗余',
      '定位：基础库 → 上层应用闭环（ops-web 前端自 MUI 起步，2026-12 已全量迁移至 Litefy）',
      '彩蛋：沙盘走廊的报刊架就是它的展位——「UI 组件库」页签内嵌 litefy.top，「手记手册」页签内嵌本站 /notes。',
    ],
    overlayType: 'iframe',
    overlaySections: ['项目查看：全屏内嵌 litefy.top（可交互）', '加载失败兜底视图（新窗口打开常驻）'],
    links: { site: LITEFY_BASE, github: undefined, note: 'GitHub 仓库占位' },
  },
  {
    id: 'ops-web',
    name: 'ops-web',
    tagline: '机房等保改造与全院网络重构中的运维中枢：应用商店 · 运维文档 · SNMP 监控',
    room: 'room1',
    roomLabel: '房间 1 · 机房运维室',
    themeColor: '#22d3ee',
    anchor: 'ops-web',
    tags: ['React + Litefy UI', 'Go + gosnmp', 'SNMPv3 多厂商', 'SVG 自绘端口面板', 'VLAN / ACL 等保改造'],
    summary:
      '2023 年机房等保改造的核心产出：内网运维平台（应用上传管理、运维文档、SNMP 网络设备监控三合一），同期完成全院网络拓扑重构与安全策略落地。SNMP 监控为自研重点——多厂商设备「自动采集 + 人工台账」合并的端口级可视化。',
    bullets: [
      '采集器：Go + gosnmp 常驻轮询（约 30~60s/轮），单设备失败容错',
      '设备范围：锐捷 NBS3200 ×3、华为 S5720/S5700、锐捷 NBR6120-E 出口网关（SNMPv3 只读 AuthPriv），多厂商差异按设备存表配置',
      '端口面板：现成组件库不匹配，自绘 SVG 端口面板（电口奇偶双排 + 光口 SFP 区，点击端口登记用途）',
      '前端 Litefy 化：2026-12 自 MUI 全量迁移至自研 Litefy UI（零依赖路由、语义 token 皮肤），布局算法逐行保留、仅换 UI 层',
      '机房配套：Syslog 集中日志支撑故障排查与安全审计；固态 + 机械双盘，定时任务每日自动备份业务数据',
      '开发协作：对话式工单独立站点（handoff-web · 8090）：前后端需求 / 缺陷 / 契约变更在同一工单内无限往返，仅发起方可关单；与 ops-web 同仓库 workspace 化共享 Litefy UI',
      '网络重构：单核心星型 → 控制网关 · 核心 · 三台汇聚半网状拓扑；VLAN 管理网与业务网分区、路由可控互通，MSTP 受设备所限退守二层环路防护',
      '安全与等保：IGS、IPSG、ACL 访问控制；初始全网静态 IP 抬高非法接入门槛，后为移动办公增补 DHCP',
      '仅内网部署，演示以录屏为准',
    ],
    overlayType: 'content',
    overlaySections: ['概览', '运维中枢链路', '项目代码（流程图 · 点击节点看脱敏代码）', '项目查看（后台管理 + 分发页 + 工单页 · 完整可交互演示）'],
    links: { github: undefined, note: 'GitHub 占位 · 内网项目仅录屏演示' },
  },
  {
    id: 'lis',
    name: 'LIS 检验服务',
    tagline: '检验科业务中枢：设备报文手写解析入库 + HTTP 接口 + 商用 HIS 同步',
    room: 'room3',
    roomLabel: '房间 3 · 检验科',
    themeColor: '#34d399',
    anchor: 'lis',
    tags: ['Go', 'PostgreSQL + Docker', '手写报文解析', 'Tauri 客户端'],
    summary:
      '接收检验设备报文，底层手写解析逻辑对接通信协议（多台国产设备的分包差异逐台适配），解析入库后对外提供 HTTP 接口、与医院外购商用 HIS 同步；Python + SQLite 快速成型，现为 Go + PostgreSQL + Docker 重构版；配套 Tauri 桌面客户端（与 PACS 共享客户端底座）。',
    bullets: [
      '业务链路：检验设备 → 报文接收 → 手写解析 → 入库 → HTTP 接口 → HIS 同步',
      '协议层：底层手写报文解析对接设备通信协议，不依赖现成解析库；多台国产设备分包逻辑逐台适配',
      '技术演进：Python + SQLite（SQLAlchemy ORM）快速成型 → 后端统一 Go 重构，迁 PostgreSQL，Docker 容器化部署',
      'Tauri 客户端面向检验科日常操作（关联报告 / 手工登记 / 历史 / 模板编辑 / 项目字典）；作品集内提供同界面的可交互 Web Demo（演示数据 · Mock）',
    ],
    overlayType: 'content',
    overlaySections: ['概览', 'LIS 流程', 'HL7 报文样例（脱敏占位）', '项目代码（流程图 · 点击节点看脱敏代码）', '对接 HIS 逻辑', '客户端预览（hip-client 检验工作站 · 可交互 Demo）'],
    flow: ['检验设备', 'HL7 接收', '解析入库', '工作站直查'],
    links: { github: undefined, note: 'GitHub 占位 · 录屏演示' },
  },
  {
    id: 'pacs',
    name: 'PACS 影像服务',
    tagline: '放射科影像链路：DICOM WorkList / C-STORE · Go 手写报文 · AI 阅片预研',
    room: 'room2',
    roomLabel: '房间 2 · DR 影像室',
    themeColor: '#60a5fa',
    anchor: 'pacs',
    tags: ['DICOM', 'Go', 'PostgreSQL + Docker', 'Tauri 客户端'],
    summary:
      '实现 DICOM Modality WorkList 与 C-STORE，与外购商用 HIS 的检查申请单联动；报文处理从 DICOM 库起步、后用 Go 原生手写并补齐不定长解析；现后端为 Go + PostgreSQL + Docker 版本；配套 Tauri 桌面客户端（与 LIS 共享客户端底座，独立房间独立展示）。',
    bullets: [
      '业务链路：HIS 申请单 → WorkList → DR 设备登记 → C-STORE 回传入库 → 工作站浏览',
      'DICOM 能力：WorkList 查询、C-STORE（Storage SCP）、Transfer Syntax 协商',
      '报文层：DICOM 库起步 → Go 原生手写报文处理，踩坑不定长报文解析并补齐',
      '设备适配：Worklist 受设备业务规则限制仅返回当日检查任务，完成适配调试',
      'AI 辅助阅片预研（已暂停）：裁剪照射视野 → 通用大模型识别病灶 → 向量化召回相似病例；效果与性能评估后暂停，代码保留',
    ],
    overlayType: 'content',
    overlaySections: ['概览', 'WorkList / C-STORE 流程', '对接 HIS 申请单逻辑', '项目代码（流程图 · 点击节点看脱敏代码）', '客户端预览（hip-client 影像工作站 · 可交互 Demo）'],
    extra: [
      {
        kicker: '预研笔记',
        title: 'AI 辅助阅片：为什么暂停',
        text: '在自研 PACS 上预研 AI 阅片，工程上跑通了完整设想流程；综合效果与性能评估后暂停开发，代码保留未上线。',
        list: [
          '设想流程：裁剪有效照射视野消除体位偏移 → 模型识别异常、输出病灶归一化坐标与可疑诊断 → 影像向量化，按体位 / 图像 / 诊断文本相似度召回 Top3 历史病例供医生对比',
          '瓶颈一：院内终端多为低配 i3，无法本地部署医学模型，只能调用线上通用大模型',
          '瓶颈二：通用模型并非医疗专用，阅片准确率不足、容易误判',
          '瓶颈三：向量化与调用链路单病例一两分钟；医院新开设、病例积累少，相似病例检索从未实际触发',
          '结论：识别异常后保存坐标与评估结果、医生确认可靠病例入库的闭环设计保留在代码里——「知道什么时候停」也是工程判断',
        ],
      },
    ],
    links: { github: undefined, note: 'GitHub 占位 · 录屏演示' },
  },
  {
    id: 'checkup',
    name: '体检中心',
    tagline: '公卫年度体检数据聚合 · 从 SSR 到 Tauri 的客户端化 · 2025 智能化升级',
    room: 'room4',
    roomLabel: '房间 4 · 体检中心',
    themeColor: '#f59e0b',
    anchor: 'checkup',
    tags: ['Tauri 客户端', '数据聚合', 'DSL 查询引擎', 'AI 汇总报告'],
    summary:
      '公卫年度体检的数据聚合平台，2022 年上线、2025 年完成智能化升级：HIS 的居民档案与体检明细由客户端中转同步，自研 LIS 的检验报告经共享 PostgreSQL 直读并人工匹配，聚合为可联查、可打印的体检报告；智能化升级后打通自研 LIS 与第三方 HIS，AI 自动汇总检验与影像结果生成报告。',
    bullets: [
      '选型演进：Next.js SSR 起步，低配 i3 终端与服务器资源倒逼客户端化，Electron 验证后落 Tauri；HIS 跨域从前置 Nginx 反代做到 Rust 网络库自实现',
      '2025 智能化升级：打通自研 LIS、对接第三方 HIS 获取受检者基础信息，AI 自动汇总检验与影像结果生成报告，人工录入大幅减少',
      '业务链路：HIS 档案/明细（客户端中转）→ 共享库直读 LIS 检验 → 人工匹配关联 → 体检联查 · 报告打印',
      '自研查询 DSL：字段白名单 + 操作符封闭 + 全参数绑定，前端筛选器自由度与防注入兼得',
      '覆盖式 upsert：HIS 数据重推天然幂等；定量白名单之外的明细丢弃单独计数、可对账',
      'Tauri 客户端面向公卫科日常操作（通知 → 关联报告 → 打印报告 → 体检历史 → 统计报表与 AI 年度分析）；作品集内提供同界面的可交互 Web Demo（演示数据 · Mock）',
    ],
    overlayType: 'content',
    overlaySections: ['概览', '体检数据聚合流程', 'DSL 查询设计', '项目代码（流程图 · 点击节点看脱敏代码）', '客户端预览（hip-client 公卫体检工作站 · 可交互 Demo）'],
    flow: ['HIS 档案/明细（客户端中转）', 'LIS 检验直读', '人工匹配关联', '体检联查', '报告打印'],
    links: { github: undefined, note: 'GitHub 占位 · 录屏演示' },
  },
]

export const projectById = (id: ProjectId): Project => PROJECTS.find((p) => p.id === id)!

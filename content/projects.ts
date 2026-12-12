// 四个项目 · 单一数据源（蓝图 04.3）
// 同一份数据供三处消费：标准版项目区 / HTML 浮层 / 3D 热点与房间导航。
// 当前为骨架阶段：正文全部占位，浮层内容区块标题按蓝图 03 结构列出，后续逐项填充。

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
  links: { site?: string; github?: string; note?: string }
}

export const PROJECTS: Project[] = [
  {
    id: 'litefy',
    name: 'Litefy UI',
    tagline: '自研前端基础组件库 · 独立文档站 litefy.top 线上运行',
    room: 'corridor-tv',
    roomLabel: '走廊 · 壁挂电视',
    themeColor: '#8b7cff',
    anchor: 'litefy-ui',
    tags: ['组件库工程化', '文档站', 'React + TypeScript'],
    summary:
      '自研前端基础组件库，独立站点 litefy.top，是本作品集中唯一有线上可访问文档站的项目；支撑 ops-web 与后续医疗 Web 预览页面。',
    bullets: [
      '定位：基础库 → 上层应用闭环（ops-web 前端自 MUI 起步，按模块渐进迁移至 Litefy）',
      '内容：通用组件 + 文档站（组件演示、API 说明、示例代码）',
      '彩蛋：展厅入口那台壁挂电视，正在轮播 Litefy 组件演示（视频纹理占位中）',
    ],
    overlayType: 'iframe',
    overlaySections: ['iframe 加载 litefy.top（上线前实测 X-Frame-Options）', '加载失败兜底视图', '新窗口打开按钮（常驻）'],
    links: { site: 'https://litefy.top', github: undefined, note: 'GitHub 仓库占位' },
  },
  {
    id: 'ops-web',
    name: 'ops-web',
    tagline: '内网一体化运维平台：应用商店 · 运维文档 · SNMP 网络设备监控',
    room: 'room1',
    roomLabel: '房间 1 · 机房运维室',
    themeColor: '#22d3ee',
    anchor: 'ops-web',
    tags: ['React', 'Go + gosnmp', 'SNMPv3 多厂商', 'SVG 自绘端口面板'],
    summary:
      '为内部团队打造的运维平台：应用上传管理、运维文档、SNMP 网络设备监控三合一。SNMP 监控为自研重点——多厂商设备「自动采集 + 人工台账」合并的端口级可视化。',
    bullets: [
      '采集器：Go + gosnmp 常驻轮询（约 30~60s/轮），单设备失败容错',
      '设备范围：锐捷 NBS3200 ×3、华为 S5720/S5700、锐捷 NBR6120-E 出口网关（SNMPv3 只读 AuthPriv）',
      '多厂商差异按设备存表配置，不做全局硬编码',
      '端口面板：现成组件库不匹配，自绘 SVG（不绑死 MUI，为迁移 Litefy 留边界）',
      '仅内网部署，演示以录屏为准',
    ],
    overlayType: 'content',
    overlaySections: ['概览', '架构图（SVG 占位）', '流程与代码（4 个折叠分片占位）', '难点总结', '客户端预览（hip-client demo · 占位）', 'GitHub 链接'],
    links: { github: undefined, note: 'GitHub 占位 · 内网项目仅录屏演示' },
  },
  {
    id: 'lis',
    name: 'LIS 检验服务',
    tagline: '检验科业务中枢：HL7 接收解析入库 + HTTP 接口 + 商用 HIS 同步',
    room: 'room3',
    roomLabel: '房间 3 · 检验科',
    themeColor: '#34d399',
    anchor: 'lis',
    tags: ['HL7 v2', '后端服务', 'Tauri 客户端', '商用 HIS 对接'],
    summary:
      '接收检验设备 HL7 消息，解析入库，对外提供 HTTP 接口，与医院外购商用 HIS 同步检验业务；配套 Tauri 桌面客户端（与 PACS 共享客户端底座）。',
    bullets: [
      '业务链路：检验设备 → HL7 接收 → 解析 → 入库 → HTTP 接口 → HIS 同步',
      'Tauri 客户端面向检验科日常操作（登记 / 结果查看 / 状态同步）',
      '网页不直接运行 Tauri 客户端，预览优先录屏；Web 预览版复刻为可选二期',
    ],
    overlayType: 'content',
    overlaySections: ['概览', 'LIS 流程', 'HL7 报文样例（脱敏占位）', '项目代码（流程图 · 点击节点看脱敏代码）', '对接 HIS 逻辑', '客户端预览（hip-client demo · 占位）'],
    flow: ['检验设备', 'HL7 接收', '解析入库', '工作站直查'],
    links: { github: undefined, note: 'GitHub 占位 · 录屏演示' },
  },
  {
    id: 'pacs',
    name: 'PACS 影像服务',
    tagline: '放射科影像链路：DICOM WorkList / C-STORE + 商用 HIS 申请单联动',
    room: 'room2',
    roomLabel: '房间 2 · DR 影像室',
    themeColor: '#60a5fa',
    anchor: 'pacs',
    tags: ['DICOM', '后端服务', 'Tauri 客户端', '商用 HIS 对接'],
    summary:
      '实现 DICOM Modality WorkList 与 C-STORE，与外购商用 HIS 的检查申请单联动；配套 Tauri 桌面客户端（与 LIS 共享客户端底座，独立房间独立展示）。',
    bullets: [
      '业务链路：HIS 申请单 → WorkList → DR 设备登记 → C-STORE 回传入库 → 工作站浏览',
      'DICOM 能力：WorkList 查询、C-STORE（Storage SCP）、Transfer Syntax 协商',
      '与 LIS 同规则：录屏优先，独立录屏、独立浮层，不与 LIS 合并',
    ],
    overlayType: 'content',
    overlaySections: ['概览', 'WorkList / C-STORE 流程', '对接 HIS 申请单逻辑', '项目代码（流程图 · 点击节点看脱敏代码）', '客户端预览（hip-client demo · 占位）'],
    links: { github: undefined, note: 'GitHub 占位 · 录屏演示' },
  },
  {
    id: 'checkup',
    name: '体检中心',
    tagline: '公卫年度体检数据聚合 · 对接商用 HIS 与自研 LIS 生成体检报告',
    room: 'room4',
    roomLabel: '房间 4 · 体检中心',
    themeColor: '#f59e0b',
    anchor: 'checkup',
    tags: ['数据聚合', 'DSL 查询引擎', '商用 HIS 对接', '共享 PG 直读'],
    summary:
      '公卫年度体检的数据聚合平台：HIS 的居民档案与体检明细由客户端中转同步（HIS 登录依赖浏览器加密库、服务端无法直连），自研 LIS 的检验报告经共享 PostgreSQL 直读并人工匹配，最终聚合为可联查、可打印的体检报告。',
    bullets: [
      '业务链路：HIS 档案/明细（客户端中转）→ 共享库直读 LIS 检验 → 人工匹配关联 → 体检联查 · 报告打印',
      '自研查询 DSL：字段白名单 + 操作符封闭 + 全参数绑定，前端筛选器自由度与防注入兼得',
      '覆盖式 upsert：HIS 数据重推天然幂等；定量白名单之外的明细丢弃单独计数、可对账',
    ],
    overlayType: 'content',
    overlaySections: ['概览', '体检数据聚合流程', 'DSL 查询设计', '项目代码（流程图 · 点击节点看脱敏代码）', '客户端预览（hip-client demo · 占位）'],
    flow: ['HIS 档案/明细（客户端中转）', 'LIS 检验直读', '人工匹配关联', '体检联查', '报告打印'],
    links: { github: undefined, note: 'GitHub 占位 · 录屏演示' },
  },
]

export const projectById = (id: ProjectId): Project => PROJECTS.find((p) => p.id === id)!

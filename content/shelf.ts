// 技术集主页数据（与 content/projects.ts 同源，只补主页需要的编排信息）
// 作品位 = 沙盘站位：卡片与走廊图都靠 station 深链把访客送进对应展位。

import type { ProjectId } from './projects'
import type { StationId } from './stations'

export interface ShelfRoom {
  projectId: ProjectId
  no: string
  /** 走廊图里的短名 */
  short: string
  /** 卡片底部的房间名 */
  room: string
  station: StationId
  /** 走廊图里的备注（做了什么东西摆在房间里） */
  note: string
}

// 顺序 = 沙盘自西向东的叙事：入口 → 组件库 → 机房 → DR → 检验科 → 体检中心
export const SHELF_ROOMS: ShelfRoom[] = [
  { projectId: 'litefy', no: '01', short: '走廊', room: '走廊 · 报刊架', station: 'S1', note: '组件库 · 手记' },
  { projectId: 'ops-web', no: '02', short: '机房', room: '房间 1 · 机房运维室', station: 'S3', note: 'SNMP 端口面板' },
  { projectId: 'pacs', no: '03', short: 'DR 室', room: '房间 2 · DR 影像室', station: 'S4', note: 'WorkList · C-STORE' },
  { projectId: 'lis', no: '04', short: '检验科', room: '房间 3 · 检验科', station: 'S5', note: 'HL7 接收链路' },
  { projectId: 'checkup', no: '05', short: '体检中心', room: '房间 4 · 体检中心', station: 'S7', note: '体检数据聚合' },
]

export const roomOf = (id: ProjectId): ShelfRoom => SHELF_ROOMS.find((r) => r.projectId === id)!
export const studioHref = (station: StationId): string => `/studio/?station=${station}`

/** 构建轨迹：按真实上线时间排（2022 体检起步 → 2023 基础设施 → 2023末~24 自研库 → 2025 影像与检验 → 2026 求职季重构）；雇主不上网，年份是事实性内容可以写。 */
export const BUILD_STEPS = [
  {
    time: '2022',
    heading: '体检中心',
    description:
      '第一间房：公卫体检的名单登记、外包报告录入与报告生成。Next.js SSR 起步，低配终端与服务器资源倒逼客户端化——Electron 验证后落 Tauri，HIS 跨域从前置 Nginx 反代做到 Rust 自实现。',
  },
  {
    time: '2023',
    heading: 'OpsWeb 与全院网络重构',
    description:
      '机房等保改造一年做了两件事：运维后台（SNMP 多厂商采集、Syslog 集中日志、双盘每日备份）与网络重构（半网状拓扑、VLAN 分区、IGS/IPSG/ACL 落地等保）。',
  },
  {
    time: '2023',
    heading: '外网查询平台',
    description:
      '政策要求的居民体检报告外网查询：ZeroTier 可信隧道打通内外网，阿里云做跳板只读查询，账密加 Token 校验防参数篡改；后由区域统一平台承接，入口下线。',
  },
  {
    time: '2023~2024',
    heading: 'Litefy UI 初版',
    description:
      '参考 shadcn 思路自研轻量组件库，补足开箱即用、替代偏重的 Ant Design，仅在院内项目落地；同期持续客户端方案预研与院内信息化支撑。',
  },
  {
    time: '2025',
    heading: 'LIS 检验系统',
    description:
      '检验设备到位后落地：底层手写报文解析对接设备通信协议，多台国产设备的分包差异逐台适配；Python + SQLite（SQLAlchemy）快速成型，后统一 Go 化。',
  },
  {
    time: '2025',
    heading: 'PACS 影像系统',
    description:
      'DR 到位后打通影像链路：WorkList 查询、C-STORE 回传、Transfer Syntax 协商；DICOM 库起步，后用 Go 原生手写报文处理，补齐不定长解析与「仅当日任务」的 Worklist 适配。',
  },
  {
    time: '2025',
    heading: '体检智能化升级',
    description:
      '最早那间房的二次装修：打通自研 LIS、对接第三方 HIS 取受检者基础信息，AI 自动汇总检验与影像结果生成报告，人工录入大幅减少。',
  },
  {
    time: '2026',
    heading: '求职季再出发',
    description:
      'Litefy 重构至 80+ 组件并部署 Cloudflare；原有后端统一 Go 重构、迁 PostgreSQL、Docker 容器化；在 PACS 上预研 AI 辅助阅片，评估后暂停，代码保留。',
  },
]

/** 工具与边界：只写项目里真正用到的，不列愿望清单。 */
export const STACK_ROWS = [
  {
    id: 'front',
    label: '前端',
    detail: 'React 19 · TypeScript · Tailwind CSS 4 · Litefy UI（本站的按钮、卡片、列表与时间线都来自它）',
  },
  {
    id: 'server',
    label: '服务端',
    detail: 'Go · PostgreSQL · Docker · HL7 v2 · DICOM（WorkList / C-STORE） · SNMPv3',
  },
  {
    id: 'data',
    label: '数据与运维',
    detail: 'Python · SQLAlchemy · SQLite · Syslog · VLAN / MSTP · IPSG / ACL · 等保改造',
  },
  {
    id: 'desktop',
    label: '桌面端',
    detail: 'Tauri · LIS 与 PACS 共享同一套客户端底座',
  },
  {
    id: 'visual',
    label: '可视化',
    detail: 'Three.js · React Three Fiber · 自绘 SVG（端口面板 / 展厅动线）',
  },
  {
    id: 'build',
    label: '构建',
    detail: 'Next.js 静态导出 · 构建期 Shiki 高亮 · 运行时零额外请求',
  },
]

export const COLOPHONE = [
  {
    label: '内容边界',
    text: '联系方式只公开邮箱、GitHub 与微信号（见上一栏）；姓名、雇主与客户名仍不上网。设备型号、报文样例、影像与人数都做过脱敏，只保留能说明技术方案的部分。',
  },
  {
    label: '怎么做的',
    text: '主页与笔记是纯静态的 Next.js 站点：笔记在构建期读取 Markdown，Shiki 高亮、KaTeX 公式，运行时零额外请求；组件与皮肤来自 Litefy UI 的源码分发。',
  },
  {
    label: '数据',
    text: '没有统计埋点、没有第三方追踪、没有登录。页面在构建时生成，访问时不向任何分析服务发请求。',
  },
]

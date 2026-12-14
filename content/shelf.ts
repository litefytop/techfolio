// 技术集主页数据（与 content/projects.ts 同源，只补主页需要的编排信息）
// 房间 = 沙盘站位：卡片与走廊图都靠 station 深链把访客送进对应房间。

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
  { projectId: 'litefy', no: '01', short: '走廊', room: '走廊 · 壁挂电视', station: 'S1', note: '组件演示' },
  { projectId: 'ops-web', no: '02', short: '机房', room: '房间 1 · 机房运维室', station: 'S3', note: 'SNMP 端口面板' },
  { projectId: 'pacs', no: '03', short: 'DR 室', room: '房间 2 · DR 影像室', station: 'S4', note: 'WorkList · C-STORE' },
  { projectId: 'lis', no: '04', short: '检验科', room: '房间 3 · 检验科', station: 'S5', note: 'HL7 接收链路' },
  { projectId: 'checkup', no: '05', short: '体检中心', room: '房间 4 · 体检中心', station: 'S7', note: '体检数据聚合' },
]

export const roomOf = (id: ProjectId): ShelfRoom => SHELF_ROOMS.find((r) => r.projectId === id)!
export const studioHref = (station: StationId): string => `/studio/?station=${station}`

/** 构建轨迹：按系统上线的先后排，不写年份与雇主。 */
export const BUILD_STEPS = [
  {
    time: '01',
    heading: 'Litefy UI',
    description: '先把按钮、表单、浮层这些零件做齐，再让上层 Web 系统来用——组件库是 ops-web 的地基。',
  },
  {
    time: '02',
    heading: 'ops-web',
    description: '用 Litefy 撑起内网运维平台；SNMP 多厂商的端口面板没有现成组件，只能自绘 SVG。',
  },
  {
    time: '03',
    heading: 'PACS 影像服务',
    description: '从 HIS 申请单到 Modality WorkList，再到 C-STORE 回传入库，打通放射科的影像链路。',
  },
  {
    time: '04',
    heading: 'LIS 检验服务',
    description: 'HL7 报文接收、解析、入库，对外给 HTTP 接口，再把检验结果同步回商用 HIS。',
  },
  {
    time: '05',
    heading: '体检中心',
    description: 'HIS 档案由客户端中转，LIS 报告走共享库直读，人工匹配后聚合成可联查、可打印的体检报告。',
  },
  {
    time: '06',
    heading: '3D 沙盘',
    description: '把上面这些房间按真实动线摆进一条走廊，让技术集可以被“走”进去，而不是只被滚动。',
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
    detail: 'Go · HL7 v2 · DICOM（WorkList / C-STORE） · SNMPv3 · PostgreSQL',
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
    text: '这里没有姓名、邮箱、微信、雇主与客户名。所有设备型号、报文样例、影像与人数都做过脱敏，只保留能说明技术方案的部分。',
  },
  {
    label: '怎么做的',
    text: '主页是一个纯静态的 Next.js 站点，组件与皮肤来自 Litefy UI 的源码分发；沙盘单独成路由，three.js 只在 /studio 加载。',
  },
  {
    label: '数据',
    text: '没有统计埋点、没有第三方追踪、没有登录。页面在构建时生成，访问时不向任何分析服务发请求。',
  },
]

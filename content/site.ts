// 站点级信息（单一数据源）
// 原则：这是公开的技术集。姓名、联系方式、雇主、客户与真实业务数据一律不上网；
// 展厅浮层只读 role / headline / intro / keywords 这类可公开的技术画像。

export const SITE = {
  brand: 'CodeCorridor',
  wordmark: 'CODE CORRIDOR',
  title: '技术集',
  role: '前端 / 全栈工程师',
  headline: '把系统做成别人用得起来的东西',
  intro:
    '自研组件库 Litefy UI 撑起内网运维平台；医疗侧是另一条链路：' +
    '检验科的 HL7 报文、放射科的 DICOM 影像、体检中心的数据聚合，落在同一套服务端与共享客户端底座上。' +
    '这里放可公开的技术切片，以及一座按真实动线搭起来的 3D \u2060沙\u2060盘。',
  keywords: ['Litefy UI', 'ops-web', 'SNMP', 'HL7', 'DICOM', 'LIS', 'PACS', 'Tauri', 'Three.js'],
  links: {
    litefy: 'https://litefy.top',
    studio: '/studio/',
  },
  privacy: '本站是公开技术集：不放姓名、联系方式、雇主与客户信息，展示数据均已脱敏。',
} as const

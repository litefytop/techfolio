// 站点级信息（单一数据源）
// 原则：这是公开的技术集。姓名、雇主、客户与真实业务数据一律不上网；
// 联系方式按求职模式公开（邮箱 / GitHub / 微信二维码），展示数据已脱敏。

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
  // 联系方式（求职模式公开项）：微信不放明文 ID，点击弹出二维码——图片约定放 public/wechat-qr.png。
  // wechat 留空 = 只展示二维码；填上微信号后，弹层底部会自动多一行「一键复制」（移动端最顺的添加路径）。
  contact: {
    email: '516339162@qq.com',
    github: 'https://github.com/litefytop',
    wechat: 'wx_isUndefined',
  },
  links: {
    litefy: 'https://litefy.top',
    studio: '/studio/',
    notes: '/notes/',
    github: 'https://github.com/litefytop',
  },
  privacy: '联系方式（邮箱 / GitHub / 微信二维码）公开在「关于我」；姓名、雇主与客户仍不上网，展示数据均已脱敏。',
} as const

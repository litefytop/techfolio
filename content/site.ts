// 站点级信息（单一数据源 · 占位）
// 【占位】姓名、联系方式等待真实资料后替换；见 docs/00-overview.md M0 资料清单

export const SITE = {
  name: 'CodeCorridor',
  owner: '【你的名字】', // 占位
  role: '前端 / 全栈工程师',
  headline: '关注组件库建设与医疗信息化系统集成',
  keywords: ['Litefy UI', 'ops-web', 'SNMP', 'HL7', 'DICOM', 'LIS', 'PACS', 'Tauri', 'Three.js'],
  intro:
    '我做“别人用得起来的东西”：自研组件库 Litefy UI（litefy.top）支撑内部运维平台 ops-web；' +
    '为医院检验科与放射科构建 LIS / PACS 服务，打通 HL7 与 DICOM 协议、与商用 HIS 联动，并以 Tauri 交付桌面客户端。',
  contact: {
    email: 'todo@example.com', // 占位：求职专用邮箱（与日常邮箱隔离）
    github: 'https://github.com/your-name', // 占位：GitHub
    litefy: 'https://litefy.top',
    wechat: '【你的微信号】', // 占位：微信号（纯文本展示，不做外链）
  },
  experience: [
    // 占位：工作经历时间线
    { period: '20XX – 至今', title: '【公司/单位占位】', desc: '负责 XXX 系统（占位一句话），与下方四个项目的对应关系待补充。' },
    { period: '20XX – 20XX', title: '【公司/单位占位】', desc: '负责 XXX 系统（占位一句话）。' },
    { period: '20XX – 20XX', title: '【学校占位】', desc: '专业（占位）。' },
  ],
} as const

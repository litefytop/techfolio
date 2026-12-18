// 「关于我」板块数据（主页 05 区消费；联系方式值在 content/site.ts 的 SITE.contact）// 文案按仓库里的真实产出拟的草稿：改口吻直接改这里，别在组件里硬编码。

export const ABOUT = {
  /** 开头自我介绍（第一人称，不写姓名与雇主） */
  intro:
    '前端 / 全栈方向，喜欢把系统做成别人用得起来的东西。日常一半时间在写 React 与 TypeScript，' +
    '另一半在写 Go：给检验科的报文搭服务、给放射科的影像做链路；机房的 SNMP 与 VLAN、外网的 ZeroTier 隧道也都接手过，' +
    '最后把它们装进一个可以走进去的 3D 沙盘。这里放得出手的练习场都在本站：五件作品、一座沙盘、' +
    '还有一份随做随写的公开笔记。',

  /** 技术栈与兴趣（行 + 说明，不编造百分比） */
  interests: [
    {
      label: '组件库与工程化',
      text: '自研 Litefy UI（litefy.top）：骨架 + 皮肤 + 使用规范源码分发，本站全部 UI 都来自它。',
    },
    {
      label: '医疗信息化 · 网络运维',
      text: 'HL7、DICOM、检验设备协议这类"老协议"是日常；SNMP、Syslog、VLAN 这些机房侧的活也接得住——把链路讲清楚，比堆名词有意思。',
    },
    {
      label: '三维可视化',
      text: 'Three.js / R3F 把内网系统搬进 3D 沙盘；WebGPU 与 WGSL 在笔记里持续啃。',
    },
    {
      label: '写文档',
      text: '开发手册随做随写：DICOM 速查、点云手册、WebGPU 笔记，公开镜像就放在笔记一栏。',
    },
  ] as const,

  /** 技能清单（保守写实分档：只写真实做过、能答上追问的） */
  skills: [
    {
      level: '熟练',
      items: ['React', 'JavaScript', 'TypeScript', '组件库开发'],
    },
    {
      level: '熟悉',
      items: ['Python', 'SQLAlchemy', 'SQLite', 'PostgreSQL', 'DICOM', '检验设备通信协议'],
    },
    {
      level: '了解',
      items: ['Go（后端重构 / 算法练习）', 'Rust', 'Docker 容器化'],
    },
    {
      level: '其他',
      items: ['Tauri', 'Electron', 'Nginx 反向代理', 'SNMP', 'Syslog', 'VLAN', 'MSTP', 'IPSG', 'ACL', '等保基础'],
    },
  ] as const,

  /** 个人特点（zyyo 式三条，编号展示） */
  traits: [
    {
      title: '把重复的事做成工具',
      text: '每天要花超过一分钟的事，都会考虑写个脚本或组件；Litefy UI 就是这么长出来的。',
    },
    {
      title: '文档先于记忆',
      text: '踩过的坑当天落文档：速查手册、踩坑记录、推导过程，可回溯比记得住更重要。',
    },
    {
      title: '从零到上线全链路',
      text: 'Go 服务端、Tauri 客户端、Web 前端都亲手搭；喜欢把"为什么这么设计"讲清楚。',
    },
  ] as const,
} as const

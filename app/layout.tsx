import type { Metadata, Viewport } from 'next'

// 根布局只负责文档骨架与元信息。
// 两套样式各自在自己的路由段加载：主页 = app/site.css（Tailwind + Litefy），
// /studio 与 /studio3d = app/globals.css（展厅的未分层样式），避免通用类名互相覆盖。
export const metadata: Metadata = {
  title: 'CODE CORRIDOR · 个人技术集｜组件库 · 运维平台 · 医疗信息化',
  description:
    '一座能走进去的技术展览：五件作品沿一条走廊布展——自研组件库 Litefy UI（litefy.top）、内网运维平台 ops-web（SNMP 多厂商监控）、' +
    'PACS 影像服务（DICOM）、LIS 检验服务（HL7）与体检数据聚合；展厅按真实动线搭成 3D 沙盘，可自由参观。' +
    '联系方式公开在「关于我」：邮箱 / GitHub / 微信；姓名与雇主不上网，只放技术切片。',
}

export const viewport: Viewport = {
  themeColor: '#5b6cff',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-brand="indigo" suppressHydrationWarning>
      <head>
        {/* 在首帧前恢复主题，避免暗色偏好下先闪一下亮色。 */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('cc-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}

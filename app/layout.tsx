import type { Metadata, Viewport } from 'next'
import './globals.css'

// SEO（蓝图 01.7 · 占位待真实姓名/资料替换）
export const metadata: Metadata = {
  title: 'CodeCorridor · 【你的名字】｜前端工程师 · 组件库 · 医疗信息化（HL7/DICOM）',
  description:
    '个人技术作品集：自研组件库 Litefy UI（litefy.top）、内网运维平台 ops-web（SNMP 多厂商监控）、' +
    'LIS 检验服务（HL7）、PACS 影像服务（DICOM），配套 Tauri 桌面客户端；3D 创意展厅基于 Three.js/R3F。',
}

export const viewport: Viewport = {
  themeColor: '#5b6cff',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}

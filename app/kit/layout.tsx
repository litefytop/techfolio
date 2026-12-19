import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@/ui/hip/styles.css'
import './kit.css'

export const metadata: Metadata = {
  title: 'Hip UI 组件预览 · CodeCorridor',
  description: '从 PACS / LIS 临床工作台 demo 抽出的可复用控件：按钮、表单、表格、弹窗、分页、页签、Toast。',
}

// /kit 是组件预览路由：只加载 Hip UI 自己的 styles.css + 本页布局样式，
// 不引 globals.css（展厅）也不引 site.css（Tailwind + Litefy）。
export default function KitLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
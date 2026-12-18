import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '../globals.css'

// 展厅路由段的样式入口：globals.css 只在这里加载。
// 主页不引入它，Litefy 的工具类就不会被 `.block` / `footer` 这类旧通用规则压住。
export const metadata: Metadata = {
  title: '3D 沙盘 · CodeCorridor',
  description: '一座可以走进去的 3D 展览：点房间、电脑或走廊报刊架，导览员走过去，镜头跟上。',
}

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}

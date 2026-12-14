import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '../globals.css'

// 展厅路由段的样式入口：globals.css 只在这里加载。
// 主页不引入它，Litefy 的工具类就不会被 `.block` / `footer` 这类旧通用规则压住。
export const metadata: Metadata = {
  title: '3D 沙盘 · CodeCorridor',
  description: '五间房、一条走廊：点房间或电脑，导览员走过去，镜头跟上。',
}

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}

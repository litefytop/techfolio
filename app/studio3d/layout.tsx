import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '../globals.css'

// /studio3d 是 3D 沙盘之前的实验路由，同样吃展厅的 globals.css。
export const metadata: Metadata = {
  title: '3D 展厅（实验） · CodeCorridor',
}

export default function Studio3dLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}

'use client'

import { useRef } from 'react'
import { useServerInsertedHTML } from 'next/navigation'

// 主题引导脚本：首帧前从 localStorage 恢复暗色偏好，避免先闪一下亮色。
// 不直接写裸 <script>：Next 16 会在客户端渲染时报警（Scripts inside React components
// are never executed）。改用 useServerInsertedHTML 在预渲染时把同步内联脚本写进 HTML，
// 浏览器解析阶段就执行；只在首次文档加载插入一次（主题类挂在 <html> 上，软导航后仍然保留）。

const THEME_BOOT = `try{if(localStorage.getItem('cc-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`

export default function ThemeBoot() {
  const inserted = useRef(false)

  useServerInsertedHTML(() => {
    if (inserted.current) return null
    inserted.current = true
    return <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
  })

  return null
}
'use client'

import { useEffect } from 'react'

// 文档页键盘导航：Ctrl / Cmd + ← / → 切换同组上一篇 / 下一篇。
// 监听 window，输入框聚焦时不拦截；静态站直接整页跳转到相邻文档。
export default function NoteKeyboardNav({
  prevHref,
  nextHref,
}: {
  prevHref?: string
  nextHref?: string
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return

      if (e.key === 'ArrowLeft' && prevHref) {
        e.preventDefault()
        window.location.assign(prevHref)
      } else if (e.key === 'ArrowRight' && nextHref) {
        e.preventDefault()
        window.location.assign(nextHref)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prevHref, nextHref])

  return null
}
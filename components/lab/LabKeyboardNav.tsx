'use client'

import { useEffect } from 'react'

// 可视化演示页键盘导航：Ctrl / Cmd + ← / → 切换上一个 / 下一个演示。
// 演示内容直接渲染在页面里；用 composedPath()[0] 取真实焦点元素判断是否在输入框里，避免输入时误跳页。
export default function LabKeyboardNav({
  prevHref,
  nextHref,
}: {
  prevHref?: string
  nextHref?: string
}) {
  useEffect(() => {
    const go = (dir: 'prev' | 'next') => {
      const href = dir === 'prev' ? prevHref : nextHref
      if (href) window.location.assign(href)
    }

    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return
      const target = ((e.composedPath?.()[0] ?? e.target) as HTMLElement | null) || null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return

      if (e.key === 'ArrowLeft' && prevHref) {
        e.preventDefault()
        go('prev')
      } else if (e.key === 'ArrowRight' && nextHref) {
        e.preventDefault()
        go('next')
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prevHref, nextHref])

  return null
}
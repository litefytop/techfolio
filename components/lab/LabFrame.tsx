'use client'

import { useEffect, useRef, useState } from 'react'

// 交互演示内嵌框：演示页与本站同源，加载后直接读它文档的真实高度把 iframe 撑开，
// 避免出现「页面里再滚一页」的双滚动条；读不到（如被浏览器拦截）就保持初始高度。

export default function LabFrame({
  src,
  title,
  initialHeight = 680,
}: {
  src: string
  title: string
  initialHeight?: number
}) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(initialHeight)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return

    let inner: ResizeObserver | null = null
    let raf = 0

    const fit = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        try {
          const doc = frame.contentDocument
          const root = doc?.documentElement
          if (!root) return
          const next = Math.ceil(Math.max(initialHeight, root.scrollHeight, doc.body?.scrollHeight ?? 0))
          setHeight((prev) => (Math.abs(prev - next) > 1 ? next : prev))
        } catch {
          /* 读不到演示页文档时保持当前高度 */
        }
      })
    }

    const bindInner = () => {
      fit()
      inner?.disconnect()
      try {
        const body = frame.contentDocument?.body
        if (body && typeof ResizeObserver !== 'undefined') {
          inner = new ResizeObserver(fit)
          inner.observe(body)
        }
      } catch {
        /* ignore */
      }
    }

    frame.addEventListener('load', bindInner)
    const outer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    outer?.observe(frame)
    if (frame.contentDocument?.readyState === 'complete') bindInner()

    return () => {
      cancelAnimationFrame(raf)
      frame.removeEventListener('load', bindInner)
      inner?.disconnect()
      outer?.disconnect()
    }
  }, [initialHeight, src])

  return (
    <iframe
      ref={frameRef}
      src={src}
      title={title}
      className="block w-full border-0 bg-transparent"
      style={{ height }}
    />
  )
}
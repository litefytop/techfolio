'use client'

// 内嵌浏览器窗口：两种模式——
// 默认（项目演示）：内容放进固定 1280×800 的“浏览器视口”（2026-12-15 用户定），空间不够时整窗
//   等比缩小（transform scale），窗口内部自己滚动——还原真实项目的比例与密度，不随浮层拉伸变形。
// fill（书架浏览，2026-12-16 用户定）：窗口撑满 stage、不留白——浏览真实网页（/notes 笔记 /
//   litefy.top）跟随浮层尺寸即可，页面内部自己滚动，不需要演示用的固定视口。
// 地址栏为演示用假域名（.local），不指向任何真实内网地址。

import { useEffect, useRef, useState, type ReactNode } from 'react'

const FRAME_W = 1280
const FRAME_H = 800

export default function BrowserFrame({
  address,
  badge,
  children,
  fill = false,
}: {
  address: string
  badge?: string
  children: ReactNode
  /** true：窗口撑满 stage（书架浮层）；false：固定 1280×800 等比缩放（项目演示） */
  fill?: boolean
}) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    if (fill) return // fill 模式由 CSS 撑满，不参与等比缩放
    const el = stageRef.current
    if (!el) return
    const fit = () => {
      const r = el.getBoundingClientRect()
      const pad = 36 // 预留 stage 内边距
      setScale(Math.min(1, (r.width - pad) / FRAME_W, (r.height - pad) / FRAME_H))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fill])

  return (
    <div className={`bf-stage${fill ? ' bf-stage--fill' : ''}`} ref={stageRef}>
      <div
        className={`bf-window${fill ? ' bf-window--fill' : ''}`}
        style={fill ? undefined : { width: FRAME_W, height: FRAME_H, transform: `scale(${scale})` }}
        aria-label={`内嵌浏览器预览 · ${address}`}
      >
        <div className="bf-bar">
          <span className="bf-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="bf-address">{address}</span>
          {badge && <span className="owp-mock">{badge}</span>}
        </div>
        <div className="bf-canvas">{children}</div>
      </div>
    </div>
  )
}

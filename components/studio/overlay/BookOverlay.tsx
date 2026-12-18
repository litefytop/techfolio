'use client'

// 走廊杂志架浮层：内嵌浏览器窗口（BrowserFrame fill 模式撑满书页、不留白，2026-12-16 用户定）
// ——「笔记手册」内嵌本站 /notes/（文档在这里，不在 litefy.top），「UI 组件库」内嵌 litefy.top。
// 切换 tab / 首次打开时显示加载动画层：外链加载有窄带空窗，不能白屏干等；
// onLoad 后至少把动画放满 500ms 再淡出，避免「闪一下又白屏」的观感。
// 遮罩点击 / ESC（由 OverlayHost 统一处理）/ ✕ 三通道关闭。
// 站点拒绝内嵌（X-Frame-Options / frame-ancestors）或加载超时 → 兜底视图，新窗口按钮常驻。

import { useEffect, useMemo, useRef, useState } from 'react'
import { MAGAZINE_LINKS } from '@/content/magazine'
import BrowserFrame from '@/components/works/BrowserFrame'
import CloseX from '@/components/ui/CloseX'

const TABS = ['docs', 'ui'] as const
type TabKey = (typeof TABS)[number]

// 加载动画最短展示时长：onLoad 触发不代表首屏渲染完，太短会闪；太长同源页反被拖慢
const LOADER_MIN_MS = 500

export default function BookOverlay({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<TabKey>('docs')
  const active = MAGAZINE_LINKS[tab]
  const isExternal = /^https?:/i.test(active.url)
  const host = useMemo(() => {
    if (!active.url) return ''
    try {
      return new URL(active.url).host
    } catch {
      // 相对地址（/notes/）：地址栏与文案直接用路径，去掉尾斜杠更好读
      return active.url.replace(/\/+$/, '') || '/'
    }
  }, [active.url])

  const [state, setState] = useState<'loading' | 'ok' | 'blocked'>('loading')
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const shownAtRef = useRef(0)
  const minTimerRef = useRef(0)

  // 切 tab：同步回到加载态并记录起始时间（不等 effect，避免旧页闪一帧白屏）；
  // effect 里负责超时判定与计时器清理
  const switchTab = (k: TabKey) => {
    if (k === tab) return
    shownAtRef.current = performance.now()
    setState('loading')
    setTab(k)
  }

  // 超时仍未确认成功 → 视为被拒内嵌；记录本次加载起始时间（首次打开同样适用）
  useEffect(() => {
    shownAtRef.current = performance.now()
    setState('loading')
    const timeout = window.setTimeout(() => setState((s) => (s === 'loading' ? 'blocked' : s)), 7000)
    return () => {
      window.clearTimeout(timeout)
      window.clearTimeout(minTimerRef.current)
    }
  }, [active.url])

  // 被拒内嵌时浏览器把 frame 留在 about:blank（同源可读）；成功内嵌的跨站文档读不到 → 以此判别。
  // 成功加载无条件恢复 ok：超时 blocked 后 iframe 仍在后台加载，完成后自动切回内容（弱网不发卡死）
  const onFrameLoad = () => {
    try {
      const doc = frameRef.current?.contentDocument
      if (doc && doc.location?.href === 'about:blank') {
        setState('blocked')
        return
      }
    } catch {
      // 跨站文档访问被拒：正常内嵌
    }
    // 动画至少放满 LOADER_MIN_MS，再交给淡出过渡
    const elapsed = performance.now() - shownAtRef.current
    window.clearTimeout(minTimerRef.current)
    minTimerRef.current = window.setTimeout(() => setState('ok'), Math.max(0, LOADER_MIN_MS - elapsed))
  }

  return (
    <div className="overlay-mask" onClick={onClose}>
      <div className="book-wrap" role="dialog" aria-modal="true" aria-label={active.title} onClick={(e) => e.stopPropagation()}>
        <div className="book-toolbar">
          <div className="book-tabs">
            {TABS.map((k) => (
              <button
                key={k}
                type="button"
                className={`book-tab${tab === k ? ' is-active' : ''}`}
                onClick={() => switchTab(k)}
              >
                {MAGAZINE_LINKS[k].title}
              </button>
            ))}
          </div>
          <div className="book-actions">
            {active.url && (
              <a className="book-open" href={active.url} target="_blank" rel="noreferrer">
                新窗口打开 ↗
              </a>
            )}
            <button type="button" className="btn btn-sm btn-close" onClick={onClose} aria-label="关闭浏览窗口">
              <CloseX />
            </button>
          </div>
        </div>
        <BrowserFrame address={active.url || host} fill>
          {/* iframe 常驻：blocked 时隐藏但继续后台加载，成功后自动恢复显示 */}
          <iframe
            ref={frameRef}
            src={active.url}
            title={active.title}
            className={`book-iframe${state === 'blocked' ? ' is-hidden' : ''}`}
            onLoad={onFrameLoad}
          />
          {state === 'blocked' && (
            <div className="fullembed-fallback book-frame-fallback">
              <strong>{host} 未能按时打开</strong>
              <p>
                加载超时（弱网下首次打开外链会较慢），或站点返回了 X-Frame-Options / frame-ancestors
                拒绝。页面仍在后台加载，完成后会自动显示；也可以先在新窗口浏览。
              </p>
              <a className="btn btn-primary btn-sm" href={active.url} target="_blank" rel="noreferrer">
                打开 {host} ↗
              </a>
            </div>
          )}
          {/* 加载动画层：盖在 iframe 上方，onLoad 后淡出；blocked 时一并隐藏交给兜底视图 */}
          <div className={`book-loader${state === 'loading' ? '' : ' is-done'}`} aria-hidden={state !== 'loading'}>
            <div className="book-loader-ring" aria-hidden="true" />
            <div className="book-loader-text">
              <strong>正在打开 {host}</strong>
              <span>{isExternal ? '外链站点加载中，首次打开会稍慢，请稍候…' : '正在加载笔记与手册…'}</span>
            </div>
            <div className="book-loader-bar" aria-hidden="true" />
          </div>
        </BrowserFrame>
      </div>
    </div>
  )
}

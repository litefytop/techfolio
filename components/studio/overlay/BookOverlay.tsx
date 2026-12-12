'use client'

import { useState } from 'react'
import { MAGAZINE_LINKS } from '@/content/magazine'

const TABS = ['docs', 'ui'] as const
type TabKey = (typeof TABS)[number]

// 走廊杂志架的「翻开书本」浮层：左页封面 + 右页 iframe（开发文档 / UI 组件库）。
// 遮罩点击 / ESC（由 OverlayHost 统一处理）/ ✕ 三通道关闭。
export default function BookOverlay({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<TabKey>('docs')
  const active = MAGAZINE_LINKS[tab]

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
                onClick={() => setTab(k)}
              >
                {MAGAZINE_LINKS[k].title}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-sm btn-close" onClick={onClose} aria-label="合上书本">
            ✕
          </button>
        </div>
        <div className="book">
          <div className="book-cover">
            <div className="book-cover-inner">
              <div className="book-brand">CodeCorridor</div>
              <h3>{active.title}</h3>
              <p>{tab === 'docs' ? '开发文档 · 随手翻阅' : 'UI 组件库 · 即查即用'}</p>
            </div>
          </div>
          <div className="book-page">
            {active.url ? (
              <iframe src={active.url} title={active.title} className="book-iframe" />
            ) : (
              <div className="book-empty">
                <p>这一页将嵌入「{active.title}」的网页（iframe）。</p>
                <p className="book-hint">在 content/magazine.ts 里填入 url 后自动加载。</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

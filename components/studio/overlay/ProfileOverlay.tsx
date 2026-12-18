'use client'

import { SITE } from '@/content/site'
import CloseX from '@/components/ui/CloseX'

// 导览员资料卡：只展示职业定位 + 技术关键词 + 文档入口（本站 /notes 笔记 + litefy 组件库）。
// 用户要求个人隐私不上网——这里没有姓名、邮箱、微信、雇主与经历时间线。

export default function ProfileOverlay({ onClose }: { onClose: () => void }) {
  return (
    <div className="overlay-mask" onClick={onClose}>
      <div
        className="overlay-card profile-card"
        role="dialog"
        aria-modal="true"
        aria-label="关于作者"
        onClick={(e) => e.stopPropagation()}
        style={{ '--oc': '#7c6cff' } as React.CSSProperties}
      >
        <div className="overlay-head">
          <div>
            <h3>你好，我是这条走廊的作者</h3>
            <div className="overlay-sub">{SITE.role} · {SITE.headline}</div>
          </div>
          <div className="overlay-actions">
            <button className="btn btn-sm btn-close" onClick={onClose} aria-label="关闭浮层">
              <CloseX />
            </button>
          </div>
        </div>
        <div className="overlay-body">
          <p className="profile-lead">{SITE.intro}</p>
          <div className="profile-section-title">技术关键词</div>
          <div className="profile-tags">
            {SITE.keywords.map((k) => (
              <span className="profile-tag" key={k}>{k}</span>
            ))}
          </div>
          <div className="profile-section-title">公开入口</div>
          <div className="profile-contact">
            <a href={SITE.links.notes}>笔记与手册 · /notes ↗</a>
            <a href={SITE.links.litefy} target="_blank" rel="noreferrer">litefy.top · UI 组件库 ↗</a>
            <a href="/">回到技术集主页</a>
          </div>
          <p className="profile-hint">
            本站是公开技术集：不放姓名、邮箱、微信与雇主信息。文档与手册在 /notes 笔记区，组件库在 litefy.top。
          </p>
        </div>
      </div>
    </div>
  )
}

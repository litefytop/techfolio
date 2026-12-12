'use client'

import { SITE } from '@/content/site'

// 个人资料卡（导览员点击后的即时浮层）：
// 只展示职业定位 + 技术关键词 + 联系方式，不含真实姓名 / 经历时间线 / 公司名——
// 用户要求个人信息不上网，完整简历在求职软件单独投递（见 studio-blueprint §4）。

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
            <h3>你好，我是这里的作者</h3>
            <div className="overlay-sub">{SITE.role} · {SITE.headline}</div>
          </div>
          <div className="overlay-actions">
            <button className="btn btn-sm btn-close" onClick={onClose} aria-label="关闭浮层">
              ✕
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
          <div className="profile-section-title">联系方式</div>
          <div className="profile-contact">
            <a href={`mailto:${SITE.contact.email}`}>邮箱 · {SITE.contact.email}</a>
            <a href={SITE.contact.github} target="_blank" rel="noreferrer">GitHub ↗</a>
            <a href={SITE.contact.litefy} target="_blank" rel="noreferrer">litefy.top ↗</a>
            <span>微信 · {SITE.contact.wechat}</span>
          </div>
          <p className="profile-hint">完整简历（含工作经历）在求职软件单独投递；这里只留可公开的技术画像与联系方式。</p>
        </div>
      </div>
    </div>
  )
}

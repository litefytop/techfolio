'use client'

import { useEffect } from 'react'
import { SITE } from '@/content/site'
import { projectById, type ProjectId } from '@/content/projects'
import type { Hotspot } from '@/content/hotspots'
import ProjectScreen from './ProjectScreen'
import BookOverlay from './BookOverlay'
import ProfileOverlay from './ProfileOverlay'

interface Props {
  active: Hotspot | null
  onClose: () => void
}

// 浮层系统：
// - 项目类浮层（2.5D 点房间里的电脑 / 3D 点热点）→ 一块电脑屏幕，里面轮播该项目；
// - card:* 小浮层卡（仅 3D 结语门）→ 一句话卡片。
// 遮罩点击 / ESC / 屏幕上的 ✕ 三通道关闭。

export default function OverlayHost({ active, onClose }: Props) {
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onClose])

  if (!active?.overlay) return null

  const ref = active.overlay

  if (ref === 'magazine') {
    return <BookOverlay onClose={onClose} />
  }

  if (ref === 'profile') {
    return <ProfileOverlay onClose={onClose} />
  }

  if (!ref.startsWith('card:')) {
    return <ProjectScreen project={projectById(ref as ProjectId)} onClose={onClose} />
  }

  const color = active.theme
  return (
    <div className="overlay-mask" onClick={onClose}>
      <div
        className="overlay-card"
        role="dialog"
        aria-modal="true"
        aria-label={active.card!.title}
        style={{ '--oc': color } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overlay-head">
          <div>
            <h3>{active.card!.title}</h3>
          </div>
          <div className="overlay-actions">
            <button className="btn btn-sm btn-close" onClick={onClose} aria-label="关闭浮层">
              ✕
            </button>
          </div>
        </div>
        <div className="overlay-body">
          <div className="card-overlay">
            <div className="overlay-note">小浮层卡（蓝图 02.4：不展开详情）</div>
            <h4 style={{ margin: '0 0 4px' }}>{active.card!.title}</h4>
            <p>{active.card!.text}</p>
            {ref === 'card:end' && (
              <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="overlay-sub">邮箱 {SITE.contact.email}（占位） · GitHub {SITE.contact.github}（占位）</span>
                <a className="btn btn-primary btn-sm" href="/">
                  回到标准简历版
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

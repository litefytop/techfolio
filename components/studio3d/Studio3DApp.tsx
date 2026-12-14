'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { type Hotspot } from '@/content/hotspots'
import { stationById, type StationId } from '@/content/stations'
import { detectCapability } from '@/lib/capability'
import Scene from './Scene'
import HUD from '@/components/studio/hud/HUD'
import OverlayHost from '@/components/studio/overlay/OverlayHost'
import { type Hotspot3D } from '@/content/hotspots3d'

// 3D 展厅应用（/studio3d · 对比候选 B）：状态机与 2D 版一致
// Idle → Flying（相机阻尼插值）→ Arrived → Overlay → Idle。
// 站位/浮层状态用 React state 管理，与 2D 版共用 OverlayHost / 内容数据；
// 导航为右下角小地图（HUD navMode='map'）+ 站位历史栈（返回按钮 / Backspace 键回退）。

export default function Studio3DApp() {
  const [cap] = useState(detectCapability)
  const [station, setStation] = useState<StationId>('S0')
  const [visited, setVisited] = useState<StationId[]>(['S0'])
  const [history, setHistory] = useState<StationId[]>([])
  const [overlay, setOverlay] = useState<Hotspot | null>(null)
  const [showTip, setShowTip] = useState(true)

  // ref 镜像当前站位，避免 setState updater 内嵌套 setState（StrictMode 双调用）
  const stationRef = useRef<StationId>('S0')
  const historyRef = useRef<StationId[]>([])
  const overlayRef = useRef<Hotspot | null>(null)

  // 飞往目标站位（统一入口：热点 / 地图 / 返回都走这里维护历史栈）
  const goTo = useCallback((id: StationId) => {
    const prev = stationRef.current
    if (prev === id) return
    stationRef.current = id
    setStation(id)
    historyRef.current = [...historyRef.current, prev]
    setHistory(historyRef.current)
    setVisited((v) => (v.includes(id) ? v : [...v, id]))
  }, [])

  // 返回上一站位（back 栈弹出）；栈空时无操作
  const back = useCallback(() => {
    const h = historyRef.current
    if (!h.length) return
    const prev = h[h.length - 1]
    historyRef.current = h.slice(0, -1)
    setHistory(historyRef.current)
    stationRef.current = prev
    setStation(prev)
  }, [])

  // Backspace 键 = 返回上一站位（浮层打开时让位给浮层交互，不响应）
  useEffect(() => {
    overlayRef.current = overlay
  }, [overlay])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Backspace' || overlayRef.current) return
      e.preventDefault()
      back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [back])

  // 点击热点：镜头飞往目标站位，到位后（约 0.9s）打开对应浮层
  const activate = useCallback(
    (h: Hotspot3D) => {
      goTo(h.station)
      if (h.overlay) window.setTimeout(() => setOverlay(h), 900)
    },
    [goTo],
  )

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  // 移动端：提示原因并跳回技术集主页（3D 展厅同样不支持鼠标视角操作）
  useEffect(() => {
    if (!cap.mobile) return
    const t = window.setTimeout(() => window.location.replace('/'), 3500)
    return () => window.clearTimeout(t)
  }, [cap.mobile])

  if (cap.mobile) {
    return (
      <div className="studio-root">
        <div className="studio-degraded">
          <h2>该页面暂不支持移动端</h2>
          <p>出于性能与交互原因，移动端不提供展厅动画，正在为你跳转到技术集主页…</p>
          <a className="btn btn-primary" href="/">
            立即前往技术集
          </a>
        </div>
      </div>
    )
  }

  if (!cap.supported || !cap.webgl) {
    return (
      <div className="studio-root">
        <div className="studio-degraded">
          <h2>当前设备暂不支持 3D 展厅</h2>
          <p>可以试试轻量的 2.5D 等距展厅，或直接浏览技术集主页～</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <a className="btn btn-primary" href="/studio/">
              进入 2.5D 展厅
            </a>
            <a className="btn" href="/">
              返回技术集
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="studio-root">
      <div className="studio-viewport">
        <Scene station={station} onActivate={activate} />
      </div>
      <HUD
        current={station}
        visited={visited}
        onNavigate={goTo}
        slow={cap.slow || cap.lowMemory || cap.saveData}
        showTip={showTip}
        onCloseTip={() => setShowTip(false)}
        navMode="map"
        mode="3d"
      />
      {/* 「返回上一站位」贴在画面前景的地板上，不是按钮（无底色边框），有历史才出现 */}
      {history.length > 0 && (
        <div
          className="floor-back"
          role="button"
          tabIndex={0}
          aria-label="返回上一站位"
          title="返回上一站位（Backspace）"
          onClick={back}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              back()
            }
          }}
        >
          <span className="floor-back-arrow">←</span>
          返回上一站位
        </div>
      )}
      <OverlayHost active={overlay} onClose={() => setOverlay(null)} />
      <span className="sr-only">{stationById(station).label}</span>
    </div>
  )
}


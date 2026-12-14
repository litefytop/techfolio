'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { type Hotspot } from '@/content/hotspots'
import { stationById, type StationId } from '@/content/stations'
import { detectCapability } from '@/lib/capability'
import { focusOf, ISO_W, ISO_H } from './iso'
import IsoPlan from './IsoPlan'
import HUD from './hud/HUD'
import OverlayHost from './overlay/OverlayHost'

// 2.5D 等距展厅（/studio · 主候选 B）：SVG 等距沙盘 + CSS transform 镜头。
// 世界平面坐标沿用 2D 版（stations.ts / hotspots.ts 同源），镜头焦点 = 站位坐标的等距投影点。
// 状态机与 2D/3D 版一致：Idle → Flying（transform 过渡）→ Arrived → Overlay → Idle。

export default function IsoStudioApp() {
  const [cap] = useState(detectCapability)
  const [station, setStation] = useState<StationId>('S0')
  const [visited, setVisited] = useState<StationId[]>(['S0'])
  const [overlay, setOverlay] = useState<Hotspot | null>(null)
  const [showTip, setShowTip] = useState(true)
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  // 自由平移：站位聚焦之外，用户可在地图外的空白处按住拖动，临时挪动镜头
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<{ id: number; x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null)

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // 平移限幅：焦点不跑出视口，始终留 120px 可见范围
  const clampPan = useCallback(
    (x: number, y: number) => {
      const mx = Math.max(0, vp.w / 2 - 120)
      const my = Math.max(0, vp.h / 2 - 120)
      return { x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) }
    },
    [vp],
  )

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    // 可点电脑（.hot）自己处理点击，不参与平移
    if ((e.target as Element).closest('.hot')) return
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    // 阻止拖动画面时触发浏览器原生的文字选中
    e.preventDefault()
  }, [pan])

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current
      if (!d || d.id !== e.pointerId) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return
      if (!d.moved) {
        d.moved = true
        setDragging(true)
      }
      setPan(clampPan(d.panX + dx, d.panY + dy))
    },
    [clampPan],
  )

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    dragRef.current = null
    setDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }, [])

  const markVisited = useCallback((id: StationId) => {
    setVisited((v) => (v.includes(id) ? v : [...v, id]))
  }, [])

  // 点击电脑：镜头飞到该房间，到位后（约 0.9s）亮起一块电脑屏幕播放项目
  const activate = useCallback(
    (h: Hotspot) => {
      setPan({ x: 0, y: 0 })
      setStation(h.station)
      markVisited(h.station)
      if (h.overlay) window.setTimeout(() => setOverlay(h), 900)
    },
    [markVisited],
  )

  const navigate = useCallback(
    (id: StationId) => {
      setPan({ x: 0, y: 0 })
      setStation(id)
      markVisited(id)
    },
    [markVisited],
  )

  if (!cap.supported) {
    return (
      <div className="studio-root">
        <div className="studio-degraded">
          <h2>当前设备暂时不支持展厅动画</h2>
          <p>完整技术索引都在技术集主页里，一个不少～</p>
          <a className="btn btn-primary" href="/">
            返回技术集
          </a>
        </div>
      </div>
    )
  }

  // 镜头：把当前站位的等距焦点平移到视口中心并缩放，叠加用户手动平移
  const s = stationById(station)
  const [fx, fy] = focusOf(s.view.x, s.view.y)
  const worldStyle: CSSProperties = {
    width: ISO_W,
    height: ISO_H,
    transform: `translate(${vp.w / 2 - fx * s.view.zoom + pan.x}px, ${vp.h / 2 - fy * s.view.zoom + pan.y}px) scale(${s.view.zoom})`,
  }

  return (
    <div className="studio-root">
      <div
        className="studio-viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className={`studio-world${dragging ? ' is-panning' : ''}`} style={worldStyle}>
          <IsoPlan currentStation={station} onActivate={activate} />
        </div>
      </div>
      <HUD
        current={station}
        visited={visited}
        onNavigate={navigate}
        slow={cap.slow || cap.lowMemory || cap.saveData}
        showTip={showTip}
        onCloseTip={() => setShowTip(false)}
        navMode="none"
        mode="iso"
      />
      <OverlayHost active={overlay} onClose={() => setOverlay(null)} />
    </div>
  )
}


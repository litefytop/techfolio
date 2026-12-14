'use client'

import { useCallback, useEffect, useState } from 'react'
import { type Hotspot } from '@/content/hotspots'
import { STATIONS, stationById, type StationId } from '@/content/stations'
import { detectCapability } from '@/lib/capability'
import { wx, wz } from './world'
import Scene from './Scene'
import HUD from '@/components/studio/hud/HUD'
import OverlayHost from '@/components/studio/overlay/OverlayHost'

// 双点医院式 3D 沙盘应用（/studio · 替换 2.5D）：自由视角相机（Q/E 旋转 · 左键平移 · 滚轮缩放）
// + 站位状态机（点击房间/电脑 → 相机阻尼飞行 → 浮层）。房间家具永远可见，
// 挡视线的墙由场景内 FadeWalls 动态淡出（TPH 做法），不做"关房/开房"。
// 移动端不支持：直接进入本路由时提示原因并跳转技术集主页。
// 深链：/studio/?station=S5 由主页作品卡带进来，落地即停在该房间站位。

const MOBILE_REDIRECT_DELAY = 3500

// 首屏站位：/studio/?station=S5 直接落在检验科；无参数或非法值回走廊入口。
// 必须在首次渲染前算好，Guide 的挂载落位会直接站在这里，相机再阻尼跟过去。
function readBoot(): { station: StationId; goal: [number, number] } {
  const home: [number, number] = [wx(140), wz(256)]
  if (typeof window === 'undefined') return { station: 'S0', goal: home }
  const raw = new URLSearchParams(window.location.search).get('station')
  if (!raw || !STATIONS.some((s) => s.id === raw)) return { station: 'S0', goal: home }
  const s = stationById(raw as StationId)
  return { station: s.id, goal: [wx(s.view.x), wz(s.view.y)] }
}

export default function SandboxApp() {
  const [cap] = useState(detectCapability)
  const [boot] = useState(readBoot)
  const [station, setStation] = useState<StationId>(boot.station)
  const [visited, setVisited] = useState<StationId[]>(boot.station === 'S0' ? ['S0'] : ['S0', boot.station])
  const [overlay, setOverlay] = useState<Hotspot | null>(null)
  const [showTip, setShowTip] = useState(true)
  const [askExit, setAskExit] = useState(false)
  // 导览员自由寻路目标（世界米坐标 x,z）：初值 = 深链站位（或走廊家位）；点地面→点击点；点电脑→该热点位置。
  // 与 station 解耦：station 只驱动 HUD 高亮/铅门状态，人物走位完全由 guideGoal 决定（蓝图 §4）。
  const [guideGoal, setGuideGoal] = useState<[number, number]>(boot.goal)

  // 点地面任意处 → 人物走到该精确点；不动 station（纯走位，不改变 HUD/浮层）。
  const onGroundClick = useCallback((x: number, z: number) => {
    setGuideGoal([x, z])
  }, [])

  // 点击热点：
  // - 导览员（profile）= 即时弹资料卡，人物不动（见蓝图 §4）。
  // - 电脑/杂志架 = 人物走到该热点世界坐标 + 浮层即时打开（不等到位，用户要"点击即看画面"）。
  const activate = useCallback((h: Hotspot) => {
    if (h.overlay === 'profile') {
      setOverlay(h)
      return
    }
    setStation(h.station)
    setVisited((v) => (v.includes(h.station) ? v : [...v, h.station]))
    setGuideGoal([wx(h.pos[0]), wz(h.pos[1])])
    if (h.overlay) setOverlay(h)
  }, [])

  const navigate = useCallback((id: StationId) => {
    setStation(id)
    setVisited((v) => (v.includes(id) ? v : [...v, id]))
  }, [])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  // 移动端：提示原因，短暂停留后跳转技术集主页（避免用户卡在不可用的 3D 里）
  useEffect(() => {
    if (!cap.mobile) return
    const t = window.setTimeout(() => {
      window.location.replace('/')
    }, MOBILE_REDIRECT_DELAY)
    return () => window.clearTimeout(t)
  }, [cap.mobile])

  if (cap.mobile) {
    return (
      <div className="studio-root">
        <div className="studio-degraded">
          <h2>该页面暂不支持移动端</h2>
          <p>出于性能与交互原因（3D 沙盘需要鼠标旋转/平移操作），移动端不提供展厅动画，正在为你跳转到技术集主页…</p>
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
          <h2>当前设备暂不支持 3D 沙盘</h2>
          <p>完整的技术索引都在技术集主页里，一个不少～</p>
          <a className="btn btn-primary" href="/">
            返回技术集
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="studio-root">
      <div className="studio-viewport">
        <Scene
          station={station}
          guideGoal={guideGoal}
          focus={boot.station === 'S0' ? undefined : boot.goal}
          onGroundClick={onGroundClick}
          onActivate={activate}
          onExit={() => setAskExit(true)}
        />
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
        hideSceneLinks={cap.mobile}
      />
      <OverlayHost active={overlay} onClose={() => setOverlay(null)} />
      <span className="sr-only">{stationById(station).label}</span>

      {/* 出口门弹窗：确认是否退回技术集 */}
      {askExit && (
        <div className="overlay-mask" onClick={() => setAskExit(false)} role="dialog" aria-modal="true">
          <div className="exit-ask" onClick={(e) => e.stopPropagation()}>
            <div className="exit-ask-icon" aria-hidden>
              ↘
            </div>
            <h3>要离开沙盘，回到技术集吗？</h3>
            <p>沙盘只是展会动线，技术集里的索引、轨迹与说明一个不少，随时可以再进来。</p>
            <div className="exit-ask-actions">
              <button type="button" className="exit-stay" onClick={() => setAskExit(false)}>
                继续逛沙盘
              </button>
              <button type="button" className="exit-go" onClick={() => window.location.assign('/')}>
                回到技术集
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

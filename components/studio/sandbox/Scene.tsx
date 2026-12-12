'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { stationById, type StationId } from '@/content/stations'
import Building from './Building'
import Furniture from './Furniture'
import { ZONES, wx, wz } from './world'

type ControlsImpl = React.ComponentRef<typeof OrbitControls>

// 双点医院式 3D 沙盘场景（/studio）：
// 相机 = 自由视角（鼠标左键拖动平移 / 滚轮缩放 / Q·E 键绕目标旋转，俯仰限位）；
// 点击 = 仅在没有拖动的情况下才触发交互（拖动阈值 5px，用 R3F 的 e.delta 判定）；
// 站位切换 = 相机阻尼飞行到该房间（用户一操作视角即中断）；
// 遮挡 = TPH 做法：相机 → 各分区采样点的射线命中的墙自动淡出（0.12），离开视线即恢复。
// 房间与家具永远可见，不做"关房/开房"。

const LAMBDA = 3.2
// 挡视墙淡出的目标不透明度：0.70 = 墙体依然是一堵墙，只在挡视线时"略微透"（0.3 太虚，像玻璃）
const FADE_OPACITY = 0.7
// Q/E 旋转速度（rad/s），双点医院手感约 90°/s
const ROT_SPEED = 1.55

// 站位 → 相机目标点/距离（view.x/y 为 2D px 焦点，zoom 反推距离）
function stationView(id: StationId) {
  const s = stationById(id)
  const target = new THREE.Vector3(wx(s.view.x), 0.6, wz(s.view.y))
  const dist = THREE.MathUtils.clamp(34 / s.view.zoom, 7, 30)
  // 东南方向斜俯视（双点医院默认机位方向），偏移向量归一后乘距离
  const offset = new THREE.Vector3(0.34, 0.82, 0.62).normalize().multiplyScalar(dist)
  return { pos: target.clone().add(offset), target }
}

function CameraRig({
  station,
  controlsRef,
  flyRef,
}: {
  station: StationId
  controlsRef: React.MutableRefObject<ControlsImpl | null>
  flyRef: React.MutableRefObject<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean } | null>
}) {
  const { camera } = useThree()

  useEffect(() => {
    const v = stationView(station)
    flyRef.current = { pos: v.pos, target: v.target, active: true }
    // 自动化验证用：暴露 controls 给截图脚本调 polar 角度（无功能影响）
    ;(window as unknown as Record<string, unknown>).__studioControls = controlsRef.current
  }, [station, flyRef, controlsRef])

  useFrame((_, dt) => {
    const f = flyRef.current
    const c = controlsRef.current
    if (!f || !f.active || !c) return
    camera.position.x = THREE.MathUtils.damp(camera.position.x, f.pos.x, LAMBDA, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, f.pos.y, LAMBDA, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, f.pos.z, LAMBDA, dt)
    c.target.x = THREE.MathUtils.damp(c.target.x, f.target.x, LAMBDA, dt)
    c.target.y = THREE.MathUtils.damp(c.target.y, f.target.y, LAMBDA, dt)
    c.target.z = THREE.MathUtils.damp(c.target.z, f.target.z, LAMBDA, dt)
    if (camera.position.distanceTo(f.pos) < 0.08 && c.target.distanceTo(f.target) < 0.08) f.active = false
  })
  return null
}

// Q/E 键旋转：按住绕 OrbitControls target 的 Y 轴旋转（双点医院的手感，鼠标不负责旋转）
function KeyRotate({ controlsRef }: { controlsRef: React.MutableRefObject<ControlsImpl | null> }) {
  const keys = useRef({ q: false, e: false })

  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase()
      if (k === 'q') keys.current.q = true
      if (k === 'e') keys.current.e = true
    }
    const up = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase()
      if (k === 'q') keys.current.q = false
      if (k === 'e') keys.current.e = false
    }
    // 失焦时清空，避免"按住切窗口"后一直转
    const reset = () => {
      keys.current.q = false
      keys.current.e = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', reset)
    }
  }, [])

  useFrame((state, dt) => {
    const c = controlsRef.current
    if (!c) return
    const dir = (keys.current.e ? 1 : 0) - (keys.current.q ? 1 : 0)
    if (!dir) return
    // 绕 target 旋转相机位置（保持距离与俯仰角不变）
    const off = state.camera.position.clone().sub(c.target)
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir * ROT_SPEED * Math.min(dt, 0.05))
    state.camera.position.copy(c.target).add(off)
    c.update()
  })
  return null
}

// 挡视墙动态淡出：相机 → 各分区采样点连线命中的墙 → opacity 淡到 FADE_OPACITY
function FadeWalls({ wallsRef }: { wallsRef: React.MutableRefObject<THREE.Mesh[]> }) {
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const sample = useMemo(() => new THREE.Vector3(), [])
  const frame = useRef(0)

  useFrame(({ camera }) => {
    if (++frame.current % 4 !== 0) return
    const walls = wallsRef.current
    if (!walls.length) return
    const faded = new Set<string>()
    for (const z of ZONES) {
      for (const sp of z.samples) {
        sample.set(sp[0], sp[1], sp[2])
        dir.copy(sample).sub(camera.position)
        const dist = dir.length()
        if (dist < 0.5) continue
        dir.normalize()
        ray.set(camera.position, dir)
        ray.far = dist - 0.25
        for (const h of ray.intersectObjects(walls, false)) faded.add(h.object.uuid)
      }
    }
    for (const m of walls) {
      const mat = m.material as THREE.MeshToonMaterial
      const target = faded.has(m.uuid) ? FADE_OPACITY : 1
      const next = THREE.MathUtils.damp(m.userData.op ?? 1, target, 9, 0.07)
      m.userData.op = next
      mat.opacity = next
      mat.depthWrite = next > 0.5
      m.castShadow = next > 0.5
    }
  })
  return null
}

export default function Scene({
  station,
  onActivate,
  onExit,
}: {
  station: StationId
  onActivate: (h: import('@/content/hotspots').Hotspot) => void
  onExit?: () => void
}) {
  const controlsRef = useRef<ControlsImpl | null>(null)
  const flyRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean } | null>(null)
  const wallsRef = useRef<THREE.Mesh[]>([])

  const initial = useMemo(() => stationView('S0'), [])

  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      camera={{ fov: 50, near: 0.1, far: 200, position: initial.pos.toArray() }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#e6eff9']} />
      <fog attach="fog" args={['#dfeefc', 45, 130]} />

      <ambientLight intensity={0.75} />
      <hemisphereLight args={['#dceaff', '#ffe8d9', 0.7]} />
      <directionalLight
        position={[24, 34, 30]}
        intensity={1.05}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-far={90}
      />

      {/* 相机操作完全照双点医院：中键拖动 = 旋转 + 俯仰，左/右键拖动 = 平移，滚轮 = 缩放，
          Q·E = 键盘旋转。不做任何屏幕上的旋转按钮。 */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enableRotate
        mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN }}
        touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }}
        minDistance={6}
        maxDistance={44}
        minPolarAngle={0.12}
        maxPolarAngle={1.25}
        target={initial.target}
        onStart={() => {
          if (flyRef.current) flyRef.current.active = false
        }}
      />

      <CameraRig station={station} controlsRef={controlsRef} flyRef={flyRef} />
      <KeyRotate controlsRef={controlsRef} />
      <FadeWalls wallsRef={wallsRef} />

      <Building walls={wallsRef} onActivate={onActivate} inUse={station === 'S4'} onExit={onExit} />
      <Furniture onActivate={onActivate} />
    </Canvas>
  )
}

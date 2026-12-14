'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { type StationId } from '@/content/stations'
import Building from './Building'
import Furniture from './Furniture'
import Guide from './Guide'
import { ZONES } from './world'

type ControlsImpl = React.ComponentRef<typeof OrbitControls>

// 双点医院式 3D 沙盘场景（/studio）：
// 相机 = 第三人称跟随：target 恒定锁定导览员人物，人物走到哪镜头跟到哪；
//   中键拖动旋转 + 滚轮缩放 + Q·E 绕人物旋转（俯仰限位）；平移已取消（会与跟随冲突）。
// 点击 = 仅在没有拖动的情况下才触发交互（拖动阈值 5px，用 R3F 的 e.delta 判定）；
// 站位切换 = 人物走向该站位，相机跟随（不再飞行相机）；
// 遮挡 = TPH 做法：相机 → 各分区采样点的射线命中的墙自动淡出（0.12），离开视线即恢复。
// 房间与家具永远可见，不做"关房/开房"。

const LAMBDA = 3.2
// 挡视墙淡出的目标不透明度：0.70 = 墙体依然是一堵墙，只在挡视线时"略微透"（0.3 太虚，像玻璃）
const FADE_OPACITY = 0.7
// Q/E 旋转速度（rad/s），双点医院手感约 90°/s
const ROT_SPEED = 1.55

// 导览员家位（走廊西段，进门即见）——初始相机对准此处，之后由 FollowCamera 跟随
const HOME_X = 7
const HOME_Z = 12.8

// 初始机位：target = 人物家位上半身，东南斜俯视偏移。
// 深链（/?station=S5）时 target 直接落在该房间中心，并把距离收近，落地就是房间视角。
function initialView(focus?: [number, number]) {
  const target = new THREE.Vector3(focus ? focus[0] : HOME_X, 1.2, focus ? focus[1] : HOME_Z)
  const dist = focus ? 12 : 18
  const offset = new THREE.Vector3(0.34, 0.82, 0.62).normalize().multiplyScalar(dist)
  return { pos: target.clone().add(offset), target }
}

// 第三人称跟随相机：target 恒定锁定导览员位置（y 取 1.2，对准上半身）。
// 关键：只改 target，相机相对 target 的球坐标偏移交给 OrbitControls 维护——
// 这样用户中键旋转 / 滚轮缩放 / Q·E 都只改观察角度与距离，不破坏跟随；平移已禁用。
function FollowCamera({
  guideRef,
  controlsRef,
}: {
  guideRef: React.MutableRefObject<THREE.Group | null>
  controlsRef: React.MutableRefObject<ControlsImpl | null>
}) {
  const { camera, gl } = useThree()

  useEffect(() => {
    // 自动化验证用：暴露 controls 给截图脚本读相机位置（无功能影响）
    ;(window as unknown as Record<string, unknown>).__studioControls = controlsRef.current
    // 右键彻底禁用：连浏览器右键菜单也不弹（触控板右键 = 手势/菜单，用户操作必失败）
    const block = (e: MouseEvent) => e.preventDefault()
    gl.domElement.addEventListener('contextmenu', block)
    return () => gl.domElement.removeEventListener('contextmenu', block)
  }, [controlsRef, gl])

  useFrame((_, dt) => {
    const c = controlsRef.current
    const g = guideRef.current
    if (!c || !g) return
    // 目标 = 人物世界坐标（上半身高度）；阻尼跟随，人物走、镜头平滑跟上
    const nx = THREE.MathUtils.damp(c.target.x, g.position.x, LAMBDA, dt)
    const ny = THREE.MathUtils.damp(c.target.y, 1.2, LAMBDA, dt)
    const nz = THREE.MathUtils.damp(c.target.z, g.position.z, LAMBDA, dt)
    // 关键：target 与 camera.position 平移"相同的量"，保持球坐标偏移（用户旋转/缩放）不变。
    // 若只改 target，OrbitControls 会把偏移重算成新的朝向 → 镜头转向人物而非跟随平移。
    const dx = nx - c.target.x
    const dy = ny - c.target.y
    const dz = nz - c.target.z
    c.target.set(nx, ny, nz)
    camera.position.x += dx
    camera.position.y += dy
    camera.position.z += dz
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
  guideGoal,
  focus,
  onGroundClick,
  onActivate,
  onExit,
}: {
  station: StationId
  guideGoal: [number, number] // 导览员自由寻路目标（世界米坐标），由 SandboxApp 管理
  focus?: [number, number] // 深链落点（世界米坐标）：首帧相机直接对准该房间
  onGroundClick: (x: number, z: number) => void // 点地面任意处 → 走到该精确点
  onActivate: (h: import('@/content/hotspots').Hotspot) => void
  onExit?: () => void
}) {
  const controlsRef = useRef<ControlsImpl | null>(null)
  const guideRef = useRef<THREE.Group | null>(null)
  const wallsRef = useRef<THREE.Mesh[]>([])

  const initial = useMemo(() => initialView(focus), [focus])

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
        position={[30, 38, 34]}
        intensity={1.05}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-far={110}
      />

      {/* 第三人称跟随：target 锁定导览员；取消平移（避免把镜头从人物身上挪走）。
          左键 = 纯点击（地面寻路/人物/电脑）；右键 = 彻底禁用（不触发触控板手势/浏览器菜单）；
          中键拖动 = 旋转 + 俯仰，滚轮 = 缩放，Q·E = 键盘旋转（见蓝图 §1）。 */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enableRotate
        enablePan={false}
        mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: -1 as THREE.MOUSE }}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE }}
        minDistance={6}
        maxDistance={44}
        minPolarAngle={0.12}
        maxPolarAngle={1.25}
        target={initial.target}
      />

      <FollowCamera guideRef={guideRef} controlsRef={controlsRef} />
      <KeyRotate controlsRef={controlsRef} />
      <FadeWalls wallsRef={wallsRef} />

      <Building walls={wallsRef} onGroundClick={onGroundClick} inUse={station === 'S4'} onExit={onExit} />
      <Furniture onActivate={onActivate} />
      <Guide moverRef={guideRef} onActivate={onActivate} goal={guideGoal} />
    </Canvas>
  )
}

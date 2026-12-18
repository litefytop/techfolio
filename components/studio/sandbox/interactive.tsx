'use client'

// 可交互反馈（游戏化）：
// ① 手型光标（必须写 canvas 自身，viewport 的 cursor 会盖住 body 上的设置）
// ② 可点物**表面荧光**：材质本身换成亮主题色并强自发光（白桌面 + 微弱光根本看不出区别）
// ③ 物体脚下**一圈常亮光圈**（additive 叠加、趴在地上），这是游戏里最常见的“这东西能点”的诱导
// 全部是静态的：不呼吸、不随悬停变色、没有头顶浮标（用户否决过浮动箭头/呼吸动画）。

import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { hotspotById, type Hotspot } from '@/content/hotspots'

// 点击判定阈值（px）：pointerdown→pointerup 位移 ≤ 此值才算点击。
// 5px 对触控板太严——轻点时常被判成拖动吞掉（用户"点击始终失败"）；12px 宽松且安全
// （左键不绑相机操作、右键禁用，不存在"拖动视角误触点击"）。三处判定统一用此常量，与蓝图 §1 一致。
export const CLICK_SLOP = 12

/** 光标：pointer = 可点（手型），default = 默认箭头。左键纯点击、无拖拽，禁止 grab/grabbing。 */
export function useCursor() {
  const gl = useThree((s) => s.gl)
  return (c: 'pointer' | 'default') => {
    gl.domElement.style.cursor = c
  }
}

/** 地面光圈贴图（中心透明、边缘一圈亮光，径向渐变） */
function ringTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(128, 128, 56, 128, 128, 126)
  grad.addColorStop(0, 'rgba(255,255,255,0)')
  grad.addColorStop(0.55, 'rgba(255,255,255,0.10)')
  grad.addColorStop(0.82, 'rgba(255,255,255,0.75)')
  grad.addColorStop(0.94, 'rgba(255,255,255,0.35)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 4
  return t
}

/**
 * 可点物包装：拖动不算点击（R3F e.delta > 5）；光标变手型；表面荧光 + 地面光圈。
 * 命中范围 = 本体 mesh + 隐形包围盒（hitBox）+ 贴地光圈（2026-12-16 用户定：判定与高亮区域一样大，
 * 不再只靠细架子本体命中）；三者都在 group 内，命中任意一处即激活。
 * lowPriority（导览员）：同一指针同时命中其他可点物时让位（不弹资料卡、不拦截事件），
 *   只有单独点中人物/光圈才响应——解决人物挡在书架/电脑前抢点击的冲突。
 */
export function Interactive({
  hotspotId,
  onActivate,
  children,
  lowPriority = false,
  hitBox = true,
}: {
  hotspotId: string
  onActivate: (h: Hotspot) => void
  children: React.ReactNode
  /** 低优先级：与其他可点物一起被命中时让位 */
  lowPriority?: boolean
  /** 生成与包围盒等大的隐形命中盒（静态物默认开）；导览员关闭（本体 + 光圈足够，避免挡住走路点击） */
  hitBox?: boolean
}) {
  const hs = hotspotById(hotspotId)
  const cursor = useCursor()
  const scene = useThree((s) => s.scene)
  const group = useRef<THREE.Group>(null)
  const ring = useMemo(() => ringTexture(), [])
  const [disc, setDisc] = useState<{ x: number; z: number; r: number } | null>(null)
  const [hit, setHit] = useState<{ c: [number, number, number]; s: [number, number, number] } | null>(null)

  useEffect(() => {
    const g = group.current
    if (!g) return
    // 荧光色：直接用主题色（只混一点白），让它像刷了荧光漆；混白太多会过曝成一片白，反而认不出
    const glow = new THREE.Color(hs.theme).lerp(new THREE.Color('#ffffff'), 0.14)
    g.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const m of mats) {
        const mat = m as THREE.MeshToonMaterial
        if (!mat || !('emissive' in mat) || mat.userData.__glow) continue
        mat.userData.__glow = true
        mat.color.copy(glow)
        mat.emissive.copy(glow)
        mat.emissiveIntensity = 0.3
      }
    })
    // 光圈/命中盒用相对 group 的局部坐标（导览员的 Interactive 在移动 group 内，
    // 直接用 Box3 的世界坐标会双重偏移、且人物走动后不跟随）
    // 关键时序：本 effect 跑在 R3F 首帧渲染之前，此时整棵树的 matrixWorld 还是 identity，
    // 而 Box3.setFromObject 只更新自身不更新父链——挂在移动 group 内的物体（导览员）
    // 量出的 center 实为局部坐标，与强制刷新后的 origin 相减就得到“负挂载坐标”的错位偏移，
    // 光圈随人物平移时表现为反向漂移、和人分离。先整树刷一遍世界矩阵再量，包围盒与 origin 才同基准。
    scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(g)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const origin = g.getWorldPosition(new THREE.Vector3())
    setDisc({
      x: center.x - origin.x,
      z: center.z - origin.z,
      r: Math.max(size.x, size.z) * 0.78 + 0.25,
    })
    if (hitBox && size.x > 0 && size.y > 0 && size.z > 0) {
      setHit({
        c: [center.x - origin.x, center.y - origin.y, center.z - origin.z],
        s: [size.x, size.y, size.z],
      })
    }
  }, [hs.theme, hitBox])

  // 低优先级让位：本次指针命中列表里若存在其他可点物（向上找 userData.__hotspotId），
  // 人物就不响应也不拦截——事件继续派发给更远的可点物，由它激活
  const shouldYield = (e: ThreeEvent<MouseEvent>) => {
    if (!lowPriority) return false
    return e.intersections.some((it) => {
      let o: THREE.Object3D | null = it.object
      while (o) {
        const u = o.userData as { __hotspotId?: string }
        if (u.__hotspotId && u.__hotspotId !== hotspotId) return true
        o = o.parent
      }
      return false
    })
  }

  return (
    <group
      ref={group}
      userData={{ __hotspotId: hotspotId }}
      onClick={(e) => {
        if (e.delta > CLICK_SLOP) return // 拖动，不算点击
        if (shouldYield(e)) return
        e.stopPropagation()
        onActivate(hs)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        cursor('pointer')
      }}
      onPointerOut={() => cursor('default')}
    >
      {children}
      {/* 隐形命中盒：完全透明但参与射线，把判定范围补齐到包围盒 */}
      {hit && (
        <mesh position={hit.c}>
          <boxGeometry args={hit.s} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {disc && (
        <mesh position={[disc.x, 0.045, disc.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[disc.r, 40]} />
          <meshBasicMaterial
            map={ring}
            color={hs.theme}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}

/** 备用箭头（当前不用：荧光 + 光圈已足够表示“这里能点”） */
export function ArrowMesh({ position, color, opacity = 0.9 }: { position: [number, number, number]; color: string; opacity?: number }) {
  return (
    <mesh position={position} rotation={[Math.PI, 0, 0]} raycast={() => null}>
      <coneGeometry args={[0.17, 0.26, 16]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
    </mesh>
  )
}

export const ACCENT_FALLBACK = new THREE.Color('#5b6cff')

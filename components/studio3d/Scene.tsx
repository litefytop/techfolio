'use client'

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { STATIONS_3D, station3dById } from '@/content/stations3d'
import { type StationId } from '@/content/stations'
import Corridor from './scene/Corridor'
import Rooms from './scene/Rooms'
import Hotspots3D from './scene/Hotspots3D'
import { type Hotspot3D } from '@/content/hotspots3d'

// 3D 展厅场景：明亮卡通风（浅色雾 + 环境光 + 各房间主题色点光）。
// 相机 = 固定机位：站位间阻尼插值飞行，到位后不再允许环绕/缩放（交互只通过点击屏幕类设备）。

const LAMBDA = 3.4

function CameraRig({ station }: { station: StationId }) {
  const { camera } = useThree()
  const s = station3dById(station)

  const base = useMemo(() => {
    const pos = new THREE.Vector3(...s.pos)
    const look = new THREE.Vector3(...s.look)
    return { pos, look }
  }, [s])

  const cur = useRef({
    pos: new THREE.Vector3(...STATIONS_3D[0].pos),
    look: new THREE.Vector3(...STATIONS_3D[0].look),
  })

  useFrame((_, dt) => {
    const d = cur.current
    d.pos.x = THREE.MathUtils.damp(d.pos.x, base.pos.x, LAMBDA, dt)
    d.pos.y = THREE.MathUtils.damp(d.pos.y, base.pos.y, LAMBDA, dt)
    d.pos.z = THREE.MathUtils.damp(d.pos.z, base.pos.z, LAMBDA, dt)
    d.look.x = THREE.MathUtils.damp(d.look.x, base.look.x, LAMBDA, dt)
    d.look.y = THREE.MathUtils.damp(d.look.y, base.look.y, LAMBDA, dt)
    d.look.z = THREE.MathUtils.damp(d.look.z, base.look.z, LAMBDA, dt)
    camera.position.copy(d.pos)
    camera.lookAt(d.look)
  })
  return null
}

export default function Scene({ station, onActivate }: { station: StationId; onActivate: (h: Hotspot3D) => void }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 62, near: 0.1, far: 120, position: STATIONS_3D[0].pos }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#e6eff9']} />
      <fog attach="fog" args={['#dfeefc', 26, 64]} />

      {/* 全局明亮基础光（卡通常用环境+半球+顶光）；各房间主题色点光在 Rooms 内 */}
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#dceaff', '#ffe8d9', 0.75]} />
      <directionalLight position={[6, 12, 10]} intensity={0.55} />

      <CameraRig station={station} />
      <Corridor />
      <Rooms />
      <Hotspots3D current={station} onActivate={onActivate} />
    </Canvas>
  )
}

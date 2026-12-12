'use client'

import { useRef } from 'react'
import type { MeshBasicMaterial } from 'three'
import { HOTSPOTS_3D, type Hotspot3D } from '@/content/hotspots3d'
import { type StationId } from '@/content/stations'

// 3D 可交互热点：与 2.5D 同规则——只有 4 块「屏幕」（3 台电脑 + 走廊电视）。
// 不再有发光球/脉冲环/文字 pill：透明热区盖住设备本体，hover 时轮廓提亮，点击飞站位 + 弹屏幕。

const SCREEN_3D_IDS = ['tv', 'monitor-ops', 'station-pacs', 'station-lis']

function ScreenHit({ h, onActivate }: { h: Hotspot3D; onActivate: (h: Hotspot3D) => void }) {
  const mat = useRef<MeshBasicMaterial>(null)
  return (
    <mesh
      position={h.pos3}
      onClick={(e) => {
        e.stopPropagation()
        onActivate(h)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (mat.current) mat.current.opacity = 0.22
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        if (mat.current) mat.current.opacity = 0
        document.body.style.cursor = 'auto'
      }}
    >
      <boxGeometry args={[1.15, 0.9, 0.5]} />
      <meshBasicMaterial ref={mat} color={h.theme} transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

export default function Hotspots3D({
  current,
  onActivate,
}: {
  current: StationId
  onActivate: (h: Hotspot3D) => void
}) {
  // current 仍保留在 props 里（与 2.5D 同签名），但屏幕热区不需要高亮当前站位
  void current
  return (
    <group>
      {HOTSPOTS_3D.filter((h) => SCREEN_3D_IDS.includes(h.id)).map((h) => (
        <ScreenHit key={h.id} h={h} onActivate={onActivate} />
      ))}
    </group>
  )
}

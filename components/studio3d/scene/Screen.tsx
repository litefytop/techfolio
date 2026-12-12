'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import { textTexture } from './screens'
import { getToonGradient } from './toon'

const G = getToonGradient()

// 墙面/嵌入屏：纯平面贴图（meshBasicMaterial 自发光观感，toneMapped=false）
export function Screen({
  position,
  rotation = [0, 0, 0],
  size,
  tex,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  size: [number, number]
  tex: THREE.Texture
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  )
}

// 白底文字标牌：主题色描边 + 首行主题色标题（房间名 / 门牌 / 结语）
export function TextPlane({
  position,
  rotation = [0, 0, 0],
  size,
  lines,
  accent,
  bg = '#ffffff',
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  size: [number, number]
  lines: string[]
  accent: string
  bg?: string
}) {
  const tex = useMemo(() => textTexture(lines, accent, bg), [lines, accent, bg])
  return <Screen position={position} rotation={rotation} size={size} tex={tex} />
}

// 独立摆放的显示器：深色卡通外壳 + 屏
export function Monitor({
  position,
  rotation = [0, 0, 0],
  size,
  tex,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  size: [number, number]
  tex: THREE.Texture
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[size[0] + 0.09, size[1] + 0.09, 0.07]} />
        <meshToonMaterial color="#2f3550" gradientMap={G} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  )
}

'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Screen, TextPlane } from './Screen'
import { posterTexture, tvTexture } from './screens'
import { getToonGradient } from './toon'

// 走廊（明亮卡通风）：奶油白墙 + 浅蓝地板 + 亮黄灯带，toon 三阶色阶；
// 西端入口 / 东端结语墙；南墙海报 + 壁挂电视（Litefy 轮播占位，走廊中段 x=0）；
// 北墙三个门洞（Room1 机房 / Room2 DR 影像室 / Room3 检验科）+ 门楣标牌。

const G = getToonGradient()
const WALL = '#f7f1e6'

function Wall({ size, position }: { size: [number, number, number]; position: [number, number, number] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshToonMaterial color={WALL} gradientMap={G} />
    </mesh>
  )
}

// 电视屏幕：三页 Litefy 组件轮播（占位，正式版换视频纹理）
function TvCarousel() {
  const pages = useRef<THREE.CanvasTexture[]>([])
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  if (pages.current.length === 0) pages.current = [tvTexture(0), tvTexture(1), tvTexture(2)]
  useFrame(({ clock }) => {
    const i = Math.floor(clock.elapsedTime / 2.6) % 3
    if (mat.current && mat.current.map !== pages.current[i]) mat.current.map = pages.current[i]
  })
  return (
    <mesh position={[0, 1.8, 7.78]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[2.3, 1.32]} />
      <meshBasicMaterial ref={mat} map={pages.current[0]} toneMapped={false} />
    </mesh>
  )
}

export default function Corridor() {
  return (
    <group>
      {/* 地板 / 天花板 */}
      <mesh position={[0, 0, 5.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26.64, 5.24]} />
        <meshToonMaterial color="#bcd7ee" gradientMap={G} />
      </mesh>
      <mesh position={[0, 3.2, 5.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26.64, 5.24]} />
        <meshToonMaterial color="#fbf6ea" gradientMap={G} />
      </mesh>

      {/* 南墙（电视 + 海报） */}
      <Wall size={[26.64, 3.2, 0.24]} position={[0, 1.6, 8]} />
      {/* 北墙（三个门洞 + 门楣） */}
      <Wall size={[3.5, 3.2, 0.24]} position={[-11.45, 1.6, 3]} />
      <Wall size={[6.1, 3.2, 0.24]} position={[-4.25, 1.6, 3]} />
      <Wall size={[6.1, 3.2, 0.24]} position={[4.25, 1.6, 3]} />
      <Wall size={[3.5, 3.2, 0.24]} position={[11.45, 1.6, 3]} />
      {[-8.5, 0, 8.5].map((x) => (
        <Wall key={`lintel-${x}`} size={[2.4, 0.4, 0.24]} position={[x, 3, 3]} />
      ))}
      {/* 西端入口墙 / 东端结语墙 */}
      <Wall size={[0.24, 3.2, 5.24]} position={[-13.2, 1.6, 5.5]} />
      <Wall size={[0.24, 3.2, 5.24]} position={[13.2, 1.6, 5.5]} />

      {/* 门楣标牌（走廊侧） */}
      <TextPlane position={[8.5, 2.5, 2.86]} rotation={[0, Math.PI, 0]} size={[1.9, 0.44]} lines={['01 机房运维室']} accent="#0ea5b7" />
      <TextPlane position={[0, 2.5, 2.86]} rotation={[0, Math.PI, 0]} size={[1.9, 0.44]} lines={['02 DR 影像室']} accent="#3b82f6" />
      <TextPlane position={[-8.5, 2.5, 2.86]} rotation={[0, Math.PI, 0]} size={[1.9, 0.44]} lines={['03 检验科']} accent="#0d9f6e" />

      {/* 顶灯带（避开出生点近端）+ 暖光 */}
      <mesh position={[-3, 3.08, 3.6]}>
        <boxGeometry args={[10, 0.07, 0.14]} />
        <meshBasicMaterial color="#ffd166" />
      </mesh>
      <mesh position={[3, 3.08, 7.4]}>
        <boxGeometry args={[10, 0.07, 0.14]} />
        <meshBasicMaterial color="#ffd166" />
      </mesh>
      <pointLight position={[-6, 2.85, 5.5]} color="#ffe3a3" intensity={0.5} distance={12} />
      <pointLight position={[5, 2.85, 5.5]} color="#ffe3a3" intensity={0.5} distance={12} />

      {/* 南墙海报（技能关键词占位） */}
      {(
        [
          ['React', '#8b7cff', -6.5],
          ['Go', '#2dd4a7', -4.5],
          ['HL7·DICOM', '#60a5fa', 4.5],
          ['SNMP', '#f59e0b', 6.5],
        ] as [string, string, number][]
      ).map(([label, color, x]) => (
        <mesh key={label} position={[x, 1.95, 7.86]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.8, 1.05]} />
          <meshBasicMaterial map={posterTexture(label, color)} toneMapped={false} />
        </mesh>
      ))}

      {/* 壁挂电视（Litefy 轮播占位 · 走廊中段） */}
      <mesh position={[0, 2.62, 7.9]}>
        <boxGeometry args={[0.4, 0.26, 0.1]} />
        <meshToonMaterial color="#2f3550" gradientMap={G} />
      </mesh>
      <mesh position={[0, 1.8, 7.86]}>
        <boxGeometry args={[2.5, 1.5, 0.12]} />
        <meshToonMaterial color="#2f3550" gradientMap={G} />
      </mesh>
      <TvCarousel />

      {/* 西端入口：粉门 + 招牌 + 地垫 */}
      <mesh position={[-13.0, 1.2, 5.5]}>
        <boxGeometry args={[0.08, 2.4, 1.3]} />
        <meshToonMaterial color="#f9d5e5" gradientMap={G} />
      </mesh>
      <TextPlane
        position={[-12.95, 2.75, 5.5]}
        rotation={[0, Math.PI / 2, 0]}
        size={[2.2, 0.5]}
        lines={['CODECORRIDOR', '个人技术作品集']}
        accent="#8b7cff"
      />
      <mesh position={[-11.9, 0.012, 5.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.6, 1.0]} />
        <meshBasicMaterial color="#f9d5e5" />
      </mesh>

      {/* 东端结语墙 */}
      <TextPlane
        position={[12.95, 1.9, 5.3]}
        rotation={[0, -Math.PI / 2, 0]}
        size={[2.4, 1.0]}
        lines={['谢谢观看', '点「联系我」热点']}
        accent="#f06ba8"
      />
    </group>
  )
}

'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Monitor, Screen, TextPlane } from './Screen'
import { dicomTexture, monitorTexture } from './screens'
import { getToonGradient } from './toon'

// 三个独立房间白盒（明亮卡通风）：结构程序化几何 + toon 色阶，道具为糖果色几何占位（M4 再换低模 GLB）。
// PACS（房间 2）与 LIS（房间 3）分开建模、分开灯光、分开内容，不共用装饰。
// 布局：Room1 机房(ops-web) x ∈ [-12,-5] · Room2 DR 影像室(PACS) x ∈ [-3,3] · Room3 检验科(LIS) x ∈ [5,12]；房间 z ∈ [-4.5, 2.88]。

const G = getToonGradient()
const WALL = '#f7f1e6'

function Box({
  position,
  size,
  color,
  rotation,
}: {
  position: [number, number, number]
  size: [number, number, number]
  color: string
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshToonMaterial color={color} gradientMap={G} />
    </mesh>
  )
}

function Wall({ size, position }: { size: [number, number, number]; position: [number, number, number] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshToonMaterial color={WALL} gradientMap={G} />
    </mesh>
  )
}

function RoomShell({
  cx,
  w,
  floorColor,
  accent,
  children,
}: {
  cx: number
  w: number
  floorColor: string
  accent: string
  children: React.ReactNode
}) {
  const floor = [w - 0.24, 7.26] as [number, number]
  const left = cx - w / 2
  const right = cx + w / 2
  return (
    <group>
      {/* 地板 / 天花板 / 北墙 / 两侧墙 */}
      <mesh position={[cx, 0, -0.75]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={floor} />
        <meshToonMaterial color={floorColor} gradientMap={G} />
      </mesh>
      <mesh position={[cx, 3.2, -0.75]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={floor} />
        <meshToonMaterial color="#fbf6ea" gradientMap={G} />
      </mesh>
      <Wall size={[w - 0.24, 3.2, 0.24]} position={[cx, 1.6, -4.5]} />
      <Wall size={[0.24, 3.2, 7.5]} position={[left, 1.6, -0.87]} />
      <Wall size={[0.24, 3.2, 7.5]} position={[right, 1.6, -0.87]} />
      {/* 房间主题色点光 */}
      <pointLight position={[cx, 2.7, -1]} color={accent} intensity={0.8} distance={9} />
      {children}
    </group>
  )
}

// 机柜 LED 点阵（绿/暗轮闪）
function RackLeds({ x }: { x: number }) {
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    mats.current.forEach((m, i) => {
      if (m) m.color.set((t * 1.6 + i * 0.7) % 3 < 1.7 ? '#2ee06f' : '#1d5c38')
    })
  })
  return (
    <group>
      {[0, 1, 2, 3].map((r) =>
        [0, 1].map((c) => (
          <mesh key={`${r}-${c}`} position={[x + (c - 0.5) * 0.42, 1.8 - r * 0.34, -3.58]}>
            <boxGeometry args={[0.18, 0.1, 0.02]} />
            <meshBasicMaterial ref={(m) => { mats.current[r * 2 + c] = m }} color="#2ee06f" />
          </mesh>
        )),
      )}
    </group>
  )
}

// 离心机（粉盖 + 转子自转）
function Centrifuge() {
  const rotor = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.y += dt * 4
  })
  return (
    <group position={[10.0, 0, -3.9]}>
      <mesh position={[0, 1.22, 0]}>
        <cylinderGeometry args={[0.34, 0.36, 0.32, 24]} />
        <meshToonMaterial color="#ffffff" gradientMap={G} />
      </mesh>
      <mesh position={[0, 1.42, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.08, 24]} />
        <meshToonMaterial color="#ff9fb2" gradientMap={G} />
      </mesh>
      <group ref={rotor} position={[0, 1.48, 0]}>
        {[0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].map((a) => (
          <mesh key={a} rotation={[0, a, 0]}>
            <boxGeometry args={[0.36, 0.03, 0.06]} />
            <meshToonMaterial color="#c96a80" gradientMap={G} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// 检查床（缓慢升降）
function ExamTable() {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (g.current) g.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.05
  })
  return (
    <group ref={g} position={[-1.5, 0, -2.5]}>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[0.9, 0.16, 2.1]} />
        <meshToonMaterial color="#ffffff" gradientMap={G} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.45, 0.85, 0.5]} />
        <meshToonMaterial color="#8fa3ff" gradientMap={G} />
      </mesh>
    </group>
  )
}

export default function Rooms() {
  return (
    <group>
      {/* ── Room 1 机房运维室（ops-web · 青 · 西间） ── */}
      <RoomShell cx={-8.5} w={7} floorColor="#ddeef7" accent="#bff2fb">
        <TextPlane position={[-8.5, 2.85, -4.36]} size={[2.6, 0.5]} lines={['机房运维室 · ops-web']} accent="#0ea5b7" />
        {/* 服务器机柜 ×2 + LED 轮闪 */}
        <Box position={[-10.2, 1.1, -4.0]} size={[1.0, 2.2, 0.8]} color="#7c8cf8" />
        <Box position={[-11.3, 1.1, -4.0]} size={[1.0, 2.2, 0.8]} color="#7c8cf8" />
        <RackLeds x={-10.2} />
        <RackLeds x={-11.3} />
        {/* 工位桌 + 三屏（ops-web 录屏占位） */}
        <Box position={[-9, 0.95, -3.2]} size={[2.6, 0.12, 1.0]} color="#f4d9a8" />
        <Box position={[-7.78, 0.45, -3.2]} size={[0.12, 0.9, 0.9]} color="#e8c08a" />
        <Box position={[-10.22, 0.45, -3.2]} size={[0.12, 0.9, 0.9]} color="#e8c08a" />
        <Monitor
          position={[-9, 1.38, -3.5]}
          size={[1.1, 0.62]}
          tex={monitorTexture('ops-web · 应用管理', ['应用上传 / 版本管理', '运维文档中心', 'SNMP 网络设备监控'], '#22d3ee')}
        />
        <Monitor
          position={[-8.1, 1.3, -3.5]}
          size={[0.85, 0.5]}
          tex={monitorTexture('端口面板', ['SVG 端口状态 · 台账', '多厂商 SNMPv3 采集'], '#22d3ee')}
        />
        <Monitor
          position={[-9.9, 1.3, -3.5]}
          size={[0.85, 0.5]}
          tex={monitorTexture('运维文档', ['部署手册 · 预案', '内部应用商店'], '#22d3ee')}
        />
        {/* 空调（氛围） */}
        <Box position={[-5.4, 2.5, -1]} size={[0.5, 0.6, 1.4]} color="#ffffff" />
      </RoomShell>

      {/* ── Room 2 DR 影像室（PACS · 蓝 · 中间） ── */}
      <RoomShell cx={0} w={6} floorColor="#dfe6fb" accent="#cfe0ff">
        <TextPlane position={[-1.6, 2.85, -4.36]} size={[2.2, 0.5]} lines={['DR 影像室 · PACS']} accent="#3b82f6" />
        {/* 铅防护警示（西墙内侧） */}
        <TextPlane
          position={[-2.88, 2.0, -2.5]}
          rotation={[0, Math.PI / 2, 0]}
          size={[1.1, 0.7]}
          lines={['⚠ X-Ray', '铅防护 · 注意安全']}
          accent="#f59e0b"
        />
        {/* 观片灯箱（脱敏 DICOM 占位，贴北墙内面） */}
        <Screen position={[1.2, 1.9, -4.38]} size={[1.3, 0.95]} tex={dicomTexture()} />
        {/* DR 机架（O 形环 + 球管） */}
        <group position={[1.0, 0, -2.6]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.55, 0.6, 0.3, 24]} />
            <meshToonMaterial color="#5a6c9e" gradientMap={G} />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <torusGeometry args={[1.05, 0.16, 12, 36]} />
            <meshToonMaterial color="#6c8ff0" gradientMap={G} />
          </mesh>
          <mesh position={[0, 2.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.32, 14]} />
            <meshToonMaterial color="#3b5bdb" gradientMap={G} />
          </mesh>
        </group>
        {/* 检查床（升降动画） */}
        <ExamTable />
        {/* PACS 工作站（录屏占位） */}
        <Box position={[0.5, 0.95, -3.95]} size={[2.0, 0.1, 0.8]} color="#f4d9a8" />
        <Monitor
          position={[0.9, 1.35, -4.15]}
          size={[0.95, 0.55]}
          tex={monitorTexture('PACS · 影像浏览', ['DICOM WorkList 查询', 'C-STORE 接收 / 归档', '申请单联动 · HIS 对接'], '#60a5fa')}
        />
        <Monitor position={[0.1, 1.35, -4.15]} size={[0.85, 0.5]} tex={monitorTexture('WorkList', ['检查申请单状态', '设备排程'], '#60a5fa')} />
      </RoomShell>

      {/* ── Room 3 检验科（LIS · 绿 · 东间） ── */}
      <RoomShell cx={8.5} w={7} floorColor="#ddf3e8" accent="#c9f2df">
        <TextPlane position={[8.5, 2.85, -4.36]} size={[2.2, 0.5]} lines={['检验科 · LIS']} accent="#0d9f6e" />
        {/* 实验台 + 试管排 */}
        <Box position={[8.8, 1.0, -3.9]} size={[3.4, 0.12, 0.95]} color="#ffffff" />
        <Box position={[8.8, 0.45, -3.9]} size={[3.2, 0.9, 0.8]} color="#eef7f2" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={`tube-${i}`} position={[7.4 + i * 0.2, 1.18, -4.0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.24, 10]} />
            <meshToonMaterial color={i % 2 ? '#ffb3c8' : '#7ee8c3'} gradientMap={G} />
          </mesh>
        ))}
        {/* 离心机 + 显微镜 */}
        <Centrifuge />
        <group position={[7.0, 0, -3.95]}>
          <Box position={[0, 1.1, 0]} size={[0.3, 0.08, 0.36]} color="#4c5f9e" />
          <Box position={[0.02, 1.3, 0]} size={[0.16, 0.34, 0.22]} color="#7c8cf8" />
          <mesh position={[-0.06, 1.5, 0]} rotation={[0, 0, 0.5]}>
            <cylinderGeometry args={[0.05, 0.05, 0.2, 10]} />
            <meshToonMaterial color="#4c5f9e" gradientMap={G} />
          </mesh>
        </group>
        {/* LIS 工作站（录屏占位，贴西墙） */}
        <Box position={[6.15, 0.95, -1.6]} size={[1.0, 0.1, 1.1]} color="#f4d9a8" />
        <Monitor
          position={[6.2, 1.38, -1.6]}
          rotation={[0, 0.16, 0]}
          size={[0.95, 0.55]}
          tex={monitorTexture('LIS · 检验工作站', ['HL7 接入流程', '设备 → 解析入库 → HTTP', 'HIS 同步 / Tauri 客户端'], '#2dd4a7')}
        />
      </RoomShell>
    </group>
  )
}

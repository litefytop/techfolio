'use client'

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { getToonGradient } from '@/components/studio3d/scene/toon'
import { TextPlane } from '@/components/studio3d/scene/Screen'
import { statusBannerTexture } from '@/components/studio3d/scene/screens'
import { hotspotById, type Hotspot } from '@/content/hotspots'
import { DIVIDER_COLOR, WALL_COLOR, WALL_H, exitArrowTexture, radTexture, wx, wz, type ZoneId } from './world'
import { useCursor } from './interactive'

// 建筑层：底板、地板、全高墙（含门洞 + 门）、入口/出口、走廊。
// 所有墙体注册进 wallsRef，由 Scene 的 FadeWalls 按视线遮挡动态淡出（TPH 做法）。
// 门洞位置（米）：机房 4.1–5.9 · DR 钢门 13.5–15.3 · DR 办公室 19.4–21.2 · 检验科 26.1–27.9。

const G = getToonGradient()

// 墙体注册 hook：挂载入表、卸载出表（StrictMode 双调用安全）
function useWall(walls: MutableRefObject<THREE.Mesh[]>, rooms: ZoneId[]) {
  const prev = useRef<THREE.Mesh | null>(null)
  return (m: THREE.Mesh | null) => {
    if (prev.current) {
      const i = walls.current.indexOf(prev.current)
      if (i >= 0) walls.current.splice(i, 1)
    }
    prev.current = m
    if (m) {
      m.userData.rooms = rooms
      if (m.userData.op === undefined) m.userData.op = 1
      walls.current.push(m)
    }
  }
}

// 单面墙：注册进遮挡表；rooms = 它归属的分区（相机看向这些分区且被它挡住时淡出）
function Wall({
  x1,
  x2,
  z1,
  z2,
  y = 0,
  h = WALL_H,
  color = WALL_COLOR,
  rooms,
  walls,
}: {
  x1: number
  x2: number
  z1: number
  z2: number
  y?: number
  h?: number
  color?: string
  rooms: ZoneId[]
  walls: MutableRefObject<THREE.Mesh[]>
}) {
  const ref = useWall(walls, rooms)
  return (
    <mesh ref={ref} position={[(x1 + x2) / 2, y + h / 2, (z1 + z2) / 2]} castShadow receiveShadow>
      <boxGeometry args={[x2 - x1, h, z2 - z1]} />
      <meshToonMaterial color={color} gradientMap={G} transparent opacity={1} />
    </mesh>
  )
}

// 木门（嵌在门洞里；门是实体，不参与遮挡淡出，否则看起来像"门没了一半"）
function WoodDoor({
  x1,
  x2,
  rooms,
  walls,
}: {
  x1: number
  x2: number
  rooms: ZoneId[]
  walls: MutableRefObject<THREE.Mesh[]>
}) {
  const w = (x2 - x1) * 0.82
  return (
    <group>
      <mesh position={[x1 + w / 2 + 0.06, 1.05, 10.5]} castShadow>
        <boxGeometry args={[w, 2.1, 0.09]} />
        <meshToonMaterial color="#e8dcc8" gradientMap={G} />
      </mesh>
      <mesh position={[x1 + w - 0.08, 1.05, 10.56]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshToonMaterial color="#8a6d4a" gradientMap={G} />
      </mesh>
    </group>
  )
}

// DR 操作间铅防护门（关闭状态：整扇门板填满门洞 + 圆形辐射警告，无门把手；门楣上挂电动状态 banner）
function SteelDoor({
  walls,
  inUse,
}: {
  walls: MutableRefObject<THREE.Mesh[]>
  inUse: boolean
}) {
  const rad = useMemo(() => radTexture(), [])
  // 门楣上的「工作状态」灯箱已按“简化”要求删除，只在门机箱上留一颗电源灯
  // 门洞 13.5–15.3（宽 1.8）。放射科铅门是**一整块铅板电动左右滑动**，不是对开门：
  // 门板 1.9 宽、2.4 高（正好填满洞口，闭合时压住两侧墙缝），单块无缝，沿顶部导轨平移向右侧墙。
  // 导轨长度 = 门宽的 2 倍（1.9×2 = 3.8）：右半段就是门开启后的泊位，所以必须比门长一倍。
  // 全部金属件贴在墙面外侧（z ≥ 10.70）、不嵌进门楣（10.3–10.7），否则会与门楣共面 z-fighting → 闪烁。
  // 门是实体、不进遮挡表（铅门永远不透明，才像"关着"）；挡视线的只有墙。
  return (
    <group>
      {/* 门套（两侧竖向门框，铅门沿它滑行） */}
      <mesh position={[13.38, 1.1, 10.52]} castShadow>
        <boxGeometry args={[0.09, 2.2, 0.14]} />
        <meshToonMaterial color="#8b93a3" gradientMap={G} />
      </mesh>
      <mesh position={[15.42, 1.1, 10.52]} castShadow>
        <boxGeometry args={[0.09, 2.2, 0.14]} />
        <meshToonMaterial color="#8b93a3" gradientMap={G} />
      </mesh>

      {/* 整块铅板（无中缝，单块滑门；顶到导轨下沿，导轨补掉洞口上沿那条缝） */}
      <mesh position={[14.4, 1.03, 10.5]} castShadow>
        <boxGeometry args={[1.9, 2.06, 0.09]} />
        <meshToonMaterial color="#9aa7b8" gradientMap={G} />
      </mesh>
      {/* 铅板表面的上/下压边条（整块板的两道横向骨架，不是拼接缝） */}
      <mesh position={[14.4, 1.96, 10.552]}>
        <boxGeometry args={[1.86, 0.05, 0.012]} />
        <meshToonMaterial color="#7f8899" gradientMap={G} />
      </mesh>
      <mesh position={[14.4, 0.14, 10.552]}>
        <boxGeometry args={[1.86, 0.05, 0.012]} />
        <meshToonMaterial color="#7f8899" gradientMap={G} />
      </mesh>
      {/* 滑动把手/推杆（不是旋转门把手）：贴门板的竖向细杆，供电动失效时手动推拉 */}
      <mesh position={[15.24, 1.03, 10.566]}>
        <boxGeometry args={[0.035, 1.2, 0.03]} />
        <meshToonMaterial color="#5f6878" gradientMap={G} />
      </mesh>

      {/* 顶部导轨：装在**门内侧**（DR 操作间那一面，z≈10.22，不凸到走廊），
          高度正好卡在洞口上沿（2.06–2.20），从走廊透过洞口就能看见这一条轨道。
          门板挂在导轨外侧，开启时整块**向入口方向（-x，机房那侧）滑开**。
          长度 = 门宽的 2 倍（1.9 × 2 = 3.8）：左半段是泊位，整段落在 DR 操作间北墙（10.6–13.5）＋门洞内，不跨隔断。 */}
      <mesh position={[13.44, 2.13, 10.22]}>
        <boxGeometry args={[3.8, 0.14, 0.16]} />
        <meshToonMaterial color="#4a5262" gradientMap={G} />
      </mesh>
      {/* 导轨两端限位块 */}
      <mesh position={[11.62, 2.13, 10.22]}>
        <boxGeometry args={[0.1, 0.22, 0.2]} />
        <meshToonMaterial color="#3c4351" gradientMap={G} />
      </mesh>
      <mesh position={[15.26, 2.13, 10.22]}>
        <boxGeometry args={[0.1, 0.22, 0.2]} />
        <meshToonMaterial color="#3c4351" gradientMap={G} />
      </mesh>

      {/* 门机箱（电动滑门电机，挂在导轨最西端 = 门滑开后的泊位处，靠机房那侧） */}
      <mesh position={[11.85, 2.36, 10.14]}>
        <boxGeometry args={[0.5, 0.34, 0.24]} />
        <meshToonMaterial color="#3c4351" gradientMap={G} />
      </mesh>
      {/* 门机上的电源灯（工作中亮绿），朝房间内侧 */}
      <mesh position={[11.85, 2.36, 10.012]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.035, 14]} />
        <meshBasicMaterial color={inUse ? '#22c55e' : '#94a3b8'} toneMapped={false} />
      </mesh>

      {/* 门上圆形辐射警告：整块铅板的正中（x=14.4 门板中心，y=1.03 门板高度中心） */}
      <mesh position={[14.4, 1.03, 10.556]}>
        <circleGeometry args={[0.3, 28]} />
        <meshBasicMaterial map={rad} transparent />
      </mesh>
    </group>
  )
}

// 入口（西墙，绿 · 常开无门扇）/ 出口（东墙，红 · 整扇关闭，点击弹确认框回简历）
function EndDoor({
  side,
  color,
  label,
  onExit,
}: {
  side: 'in' | 'out'
  color: string
  label: string
  onExit?: () => void
}) {
  const x = side === 'in' ? 0.85 : 31.15
  const inward = side === 'in' ? 0.05 : -0.05
  const rot: [number, number, number] = side === 'in' ? [0, Math.PI / 2, 0] : [0, -Math.PI / 2, 0]
  const isExit = side === 'out'
  const cursor = useCursor()
  const exitArrow = useMemo(() => exitArrowTexture(), [])
  return (
    <group>
      {/* 门框（两侧竖框 + 顶框），门洞是真开洞（墙已分段） */}
      <mesh position={[x, 1.2, 11.72]} castShadow>
        <boxGeometry args={[0.16, 2.4, 0.14]} />
        <meshToonMaterial color={color} gradientMap={G} />
      </mesh>
      <mesh position={[x, 1.2, 13.48]} castShadow>
        <boxGeometry args={[0.16, 2.4, 0.14]} />
        <meshToonMaterial color={color} gradientMap={G} />
      </mesh>
      <mesh position={[x, 2.46, 12.6]}>
        <boxGeometry args={[0.16, 0.14, 1.9]} />
        <meshToonMaterial color={color} gradientMap={G} />
      </mesh>

      {/* 出口：整扇红色门关闭，点击 → 确认弹窗 */}
      {isExit && (
        <mesh
          position={[x + inward * 1.4, 1.2, 12.6]}
          castShadow
          onClick={(e) => {
            if (e.delta > 5) return
            e.stopPropagation()
            onExit?.()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            cursor('pointer')
          }}
          onPointerOut={() => cursor('grab')}
        >
          <boxGeometry args={[0.07, 2.38, 1.86]} />
          <meshToonMaterial color={color} gradientMap={G} />
        </mesh>
      )}

      {/* 入口：一扇绿门开着（绕洞口北端铰链向内开 90°，门扇垂直伸进走廊，露出通道） */}
      {!isExit && (
        <group position={[x, 0, 11.74]} rotation={[0, 1.55, 0]}>
          <mesh position={[0, 1.2, 0.92]} castShadow>
            <boxGeometry args={[0.07, 2.36, 1.84]} />
            <meshToonMaterial color={color} gradientMap={G} />
          </mesh>
          {/* 门扇上的推杆把手 */}
          <mesh position={[0.055, 1.1, 1.62]}>
            <boxGeometry args={[0.035, 0.34, 0.05]} />
            <meshToonMaterial color="#0b6b4a" gradientMap={G} />
          </mesh>
        </group>
      )}

      {/* 出口指引：不再用门上的 3D 箭头，改成地坪上的「出口 →」刷字（常驻、趴地、指向东门） */}
      {isExit && (
        <mesh position={[29.6, 0.035, 12.6]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[1.95, 0.65]} />
          <meshBasicMaterial map={exitArrow} transparent toneMapped={false} />
        </mesh>
      )}

      {/* 门上方的门牌（贴在门楣内侧面，不要埋进墙体） */}
      <TextPlane position={[x + inward * 3.6, 2.68, 12.6]} rotation={rot} size={[0.92, 0.26]} lines={[label]} accent={color} />
    </group>
  )
}

// 房间地板热区：只做手型光标（不做悬停变色——高亮与标记二选一，标记由物体上的箭头承担）
function RoomFloor({
  f,
  onActivate,
}: {
  f: { key: string; rooms: ZoneId[]; x1: number; x2: number; color: string; hs?: Hotspot }
  onActivate: (h: Hotspot) => void
}) {
  const hs = f.hs
  const cursor = useCursor()
  return (
    <mesh
      position={[(f.x1 + f.x2) / 2, 0.02, 6.6]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      onClick={
        hs
          ? (e) => {
              if (e.delta > 5) return // 拖动平移，不算点击
              e.stopPropagation()
              onActivate(hs)
            }
          : undefined
      }
      onPointerOver={
        hs
          ? (e) => {
              e.stopPropagation()
              cursor('pointer')
            }
          : undefined
      }
      onPointerOut={hs ? () => cursor('grab') : undefined}
    >
      <planeGeometry args={[f.x2 - f.x1, 7.2]} />
      <meshToonMaterial color={f.color} gradientMap={G} />
    </mesh>
  )
}

export default function Building({
  walls,
  onActivate,
  inUse,
  onExit,
}: {
  walls: MutableRefObject<THREE.Mesh[]>
  onActivate: (h: Hotspot) => void
  /** DR 是否"工作中"（决定铅门上方的电动 banner 状态） */
  inUse: boolean
  /** 点出口门 → 弹确认框（是否退回简历） */
  onExit?: () => void
}) {
  // 房间地板。operation/sauna 之外的房间整间可点；DR 操作间（机房）只作背景，不响应点击，
  // 只有 DR 报告室可以点击进入（两间由全高隔墙 x15.7–16.1 分开，是独立房间）。
  const roomFloors: {
    key: string
    rooms: ZoneId[]
    x1: number
    x2: number
    color: string
    hs?: Hotspot
    z1?: number
    z2?: number
  }[] = [
    { key: 'ops', rooms: ['S3'], x1: 1.0, x2: 10.2, color: '#cfe8fa', hs: hotspotById('door1') },
    { key: 'dr-ops', rooms: ['S4'], x1: 10.6, x2: 15.7, color: '#d5efdf' },
    { key: 'dr-report', rooms: ['S4'], x1: 16.1, x2: 21.2, color: '#dbdefa', hs: hotspotById('door2') },
    { key: 'lis', rooms: ['S5'], x1: 21.6, x2: 31.0, color: '#ded7f6', hs: hotspotById('door3') },
  ]

  return (
    <group>
      {/* 底板（沙盘台座，压深一档让奶白墙站出来） */}
      <mesh position={[16, -0.07, 8.75]} receiveShadow>
        <boxGeometry args={[33.2, 0.14, 17.4]} />
        <meshToonMaterial color="#c9b894" gradientMap={G} />
      </mesh>
      <mesh position={[16, 0.01, 8.75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32.6, 16.8]} />
        <meshToonMaterial color="#e6d9bd" gradientMap={G} />
      </mesh>

      {/* 房间地板（可点的房间才挂点击判定 + 悬停提亮 + 手型光标） */}
      {roomFloors.map((f) => (
        <RoomFloor key={f.key} f={f} onActivate={onActivate} />
      ))}
      {/* 走廊地板 */}
      <mesh position={[16, 0.02, 12.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 3.8]} />
        <meshToonMaterial color="#f4e6c8" gradientMap={G} />
      </mesh>

      {/* 地坪文字（房间名刷在地板上，双点医院式常驻）。DR 操作间不挂牌：它没有展示项目，只是背景 */}
      <TextPlane position={[wx(114), 0.03, wz(82)]} rotation={[-Math.PI / 2, 0, 0]} size={[2.6, 0.44]} lines={['机房运维室 · ops-web']} accent="#0ea5b7" />
      <TextPlane position={[wx(382), 0.03, wz(100)]} rotation={[-Math.PI / 2, 0, 0]} size={[1.9, 0.42]} lines={['DR 报告室 · PACS']} accent="#5b6cff" />
      <TextPlane position={[wx(560), 0.03, wz(136)]} rotation={[-Math.PI / 2, 0, 0]} size={[2.0, 0.44]} lines={['检验科 · LIS']} accent="#0d9f6e" />


      {/* ── 外墙（东西两面开真门洞 z11.65–13.55，高 2.4） ── */}
      <Wall x1={0.7} x2={31.3} z1={2.7} z2={3.0} rooms={['S3', 'S4', 'S5', 'COR']} walls={walls} />
      <Wall x1={0.7} x2={1.0} z1={2.7} z2={11.65} rooms={['S3', 'COR']} walls={walls} />
      <Wall x1={0.7} x2={1.0} z1={13.55} z2={14.8} rooms={['S3', 'COR']} walls={walls} />
      <Wall x1={31.0} x2={31.3} z1={2.7} z2={11.65} rooms={['S5', 'COR']} walls={walls} />
      <Wall x1={31.0} x2={31.3} z1={13.55} z2={14.8} rooms={['S5', 'COR']} walls={walls} />
      <Wall x1={0.7} x2={31.3} z1={14.5} z2={14.8} rooms={['COR']} walls={walls} />
      {/* 门洞上方的门楣（不淡出） */}
      <mesh position={[0.85, 2.6, 12.6]}>
        <boxGeometry args={[0.3, 0.4, 1.9]} />
        <meshToonMaterial color={WALL_COLOR} gradientMap={G} />
      </mesh>
      <mesh position={[31.15, 2.6, 12.6]}>
        <boxGeometry args={[0.3, 0.4, 1.9]} />
        <meshToonMaterial color={WALL_COLOR} gradientMap={G} />
      </mesh>

      {/* ── 房间隔墙（并列四间） ── */}
      <Wall x1={10.2} x2={10.6} z1={3.0} z2={10.3} color={DIVIDER_COLOR} rooms={['S3', 'S4']} walls={walls} />
      <Wall x1={15.7} x2={16.1} z1={3.0} z2={10.3} color={DIVIDER_COLOR} rooms={['S4']} walls={walls} />
      <Wall x1={21.2} x2={21.6} z1={3.0} z2={10.3} color={DIVIDER_COLOR} rooms={['S4', 'S5']} walls={walls} />

      {/* ── 走廊北墙（门洞分段 + 门楣） ── */}
      <Wall x1={1.0} x2={4.1} z1={10.3} z2={10.7} rooms={['S3']} walls={walls} />
      <Wall x1={5.9} x2={10.2} z1={10.3} z2={10.7} rooms={['S3']} walls={walls} />
      <Wall x1={10.6} x2={13.5} z1={10.3} z2={10.7} rooms={['S4']} walls={walls} />
      <Wall x1={15.3} x2={19.4} z1={10.3} z2={10.7} rooms={['S4']} walls={walls} />
      <Wall x1={21.6} x2={26.1} z1={10.3} z2={10.7} rooms={['S5']} walls={walls} />
      <Wall x1={27.9} x2={31.0} z1={10.3} z2={10.7} rooms={['S5']} walls={walls} />
      {/* 门楣（门洞上方，永不淡出） */}
      {(
        [
          [4.1, 5.9],
          [13.5, 15.3],
          [19.4, 21.2],
          [26.1, 27.9],
        ] as [number, number][]
      ).map(([a, b]) => (
        <mesh key={`lintel-${a}`} position={[(a + b) / 2, 2.5, 10.5]}>
          <boxGeometry args={[b - a, 0.6, 0.4]} />
          <meshToonMaterial color={WALL_COLOR} gradientMap={G} />
        </mesh>
      ))}

      {/* ── 门 ── */}
      <WoodDoor x1={4.1} x2={5.9} rooms={['S3']} walls={walls} />
      <SteelDoor walls={walls} inUse={inUse} />
      <WoodDoor x1={19.4} x2={21.2} rooms={['S4']} walls={walls} />
      <WoodDoor x1={26.1} x2={27.9} rooms={['S5']} walls={walls} />

      {/* ── 入口（绿 · 常开）/ 出口（红 · 点击弹确认） ── */}
      <EndDoor side="in" color="#0d9f6e" label="入口" />
      <EndDoor side="out" color="#dc2626" label="出口" onExit={onExit} />
    </group>
  )
}

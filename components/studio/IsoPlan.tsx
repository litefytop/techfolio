'use client'

import { hotspotById, screenById, type Hotspot } from '@/content/hotspots'
import { stationById, type StationId } from '@/content/stations'
import {
  eastTextMatrix,
  eastWallPanel,
  floorDiamond,
  floorTextMatrix,
  isoBoxFaces,
  isoPoint,
  ISO_H,
  ISO_W,
  northWallPanel,
  poly,
  shade,
  southTextMatrix,
  southWallPanel,
  type P2,
} from './iso'

// 2.5D 等距沙盘（/studio 主候选）：布局沿用 2D 世界坐标（stations.ts / hotspots.ts 同源），
// 全部元素经 iso.ts 投影绘制：菱形底板 + 全高墙（h=WALL_H=80）+ 立体道具。
// 主流等距游戏的开房方案（三层固定渲染顺序，不做屋顶、不做画家算法穿插）：
//   第一层 墙壳 —— 所有墙体永远画在最底层；未激活房间只有墙壳可见（室内 opacity 0）。
//   第二层 走廊 —— 走廊道具、入口/出口、杂志架。
//   第三层 房间内部 —— 渲染优先度最高，压在一切墙体之上；默认 opacity 0，
//          点击房间激活后内部整体淡入，同时该房四周墙体淡出至 0.25（透视壳）。
// 详细规则见 docs/studio-blueprint.md（改渲染结构前必读）。

const INK = '#3a4a68'
const CREAM = '#f7f1e6'
const WALL_H = 80

function IsoBox({
  x,
  y,
  z = 0,
  w,
  d,
  h,
  color,
  opacity,
  noHit,
}: {
  x: number
  y: number
  z?: number
  w: number
  d: number
  h: number
  color: string
  opacity?: number
  noHit?: boolean
}) {
  const f = isoBoxFaces(x, y, z, w, d, h)
  return (
    <g stroke={INK} strokeWidth={1} opacity={opacity} style={noHit ? { pointerEvents: 'none' } : undefined}>
      <polygon points={f.south} fill={shade(color, 0.78)} />
      <polygon points={f.east} fill={color} />
      <polygon points={f.top} fill={shade(color, 1.14)} />
    </g>
  )
}

// 等距圆柱：顶面椭圆 + 侧带（离心机 / 试管 / 底座）
function IsoCyl({ x, y, z = 0, r, h, color }: { x: number; y: number; z?: number; r: number; h: number; color: string }) {
  const [cx, cyT] = isoPoint(x, y, z + h)
  const rx = r * 1.2247
  const ry = r * 0.7071
  const cyB = cyT + h
  const side = `M ${(cx - rx).toFixed(1)},${cyT.toFixed(1)} L ${(cx - rx).toFixed(1)},${cyB.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(cx + rx).toFixed(1)},${cyB.toFixed(1)} L ${(cx + rx).toFixed(1)},${cyT.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(cx - rx).toFixed(1)},${cyT.toFixed(1)} Z`
  return (
    <g stroke={INK} strokeWidth={1}>
      <path d={side} fill={shade(color, 0.82)} />
      <ellipse cx={cx} cy={cyT} rx={rx} ry={ry} fill={shade(color, 1.12)} />
    </g>
  )
}

// 面板（贴墙 / 屏幕发光面）：通用四边形 + 描边
function Panel({
  points,
  fill,
  stroke,
  opacity,
  className,
  style,
}: {
  points: string
  fill: string
  stroke?: string
  opacity?: number
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <polygon
      className={className}
      style={style}
      points={points}
      fill={fill}
      stroke={stroke ?? INK}
      strokeWidth={1}
      opacity={opacity}
    />
  )
}

// 地面区域标识（地坪字）：贴着地板画，随等距透视一起变形；所在区域时提亮
function FloorLabel({
  x,
  y,
  text,
  color,
  active,
  size = 13,
  spacing = 1.6,
}: {
  x: number
  y: number
  text: string
  color: string
  active: boolean
  size?: number
  spacing?: number
}) {
  return (
    <text
      transform={floorTextMatrix(x, y)}
      fontSize={size}
      fontWeight={800}
      letterSpacing={spacing}
      textAnchor="middle"
      fill={color}
      opacity={active ? 0.95 : 0.52}
    >
      {text}
    </text>
  )
}

// 可点的「电脑/屏幕」：不再画圆点与 pill，透明热区盖住设备主体，hover/焦点时屏幕提亮
function Clickable({
  hs,
  at,
  r,
  onActivate,
  children,
}: {
  hs: Hotspot
  at: P2
  r: number
  onActivate: (h: Hotspot) => void
  children: React.ReactNode
}) {
  return (
    <g
      className="hot"
      role="button"
      tabIndex={0}
      aria-label={hs.label}
      onClick={(e) => {
        e.stopPropagation()
        onActivate(hs)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onActivate(hs)
        }
      }}
    >
      <circle className="hot-hit" cx={at[0]} cy={at[1]} r={r} fill="transparent" />
      {children}
    </g>
  )
}

// 房间地板点击区（透明热区）：点击房间任意位置 → 镜头飞往该房间并淡出前墙展示内部
function RoomHit({ hs, floor, onActivate }: { hs: Hotspot; floor: string; onActivate: (h: Hotspot) => void }) {
  return (
    <polygon
      className="hot"
      points={floor}
      fill="transparent"
      role="button"
      tabIndex={0}
      aria-label={hs.label}
      onClick={(e) => {
        e.stopPropagation()
        onActivate(hs)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onActivate(hs)
        }
      }}
    />
  )
}

// ── 房间道具（世界 px 坐标，等距投影绘制） ──

// 办公桌工位（白色台面 + 两端青色抽屉柜 + 显示器 + 键盘鼠标垫，替代“方块托电脑”）
function DeskWorkstation({
  x,
  y,
  w,
  d,
  screenFill,
  screenStroke,
}: {
  x: number
  y: number
  w: number
  d: number
  screenFill: string
  screenStroke: string
}) {
  const mx = x + (w - 24) * 0.35
  const my = y + 3
  const sy = my + 5
  const screen = southWallPanel(mx + 1.5, mx + 22.5, sy, 15, 28)
  return (
    <g>
      <IsoBox x={x} y={y + 2} w={13} d={d - 4} h={9} color="#6da4b8" />
      <IsoBox x={x + w - 13} y={y + 2} w={13} d={d - 4} h={9} color="#6da4b8" />
      <IsoBox x={x} y={y} z={9} w={w} d={d} h={4} color="#f4f6f8" />
      <IsoBox x={mx} y={my} z={13} w={24} d={5} h={17} color="#2f3550" />
      <Panel className="ws-screen" points={screen} fill={screenFill} stroke={screenStroke} />
      <Panel className="ws-glow" points={screen} fill="#ffffff" opacity={0} stroke="none" />
      <IsoBox x={mx + 4} y={y + d - 9} z={13} w={13} d={5} h={1.4} color="#e8ecf2" />
      <IsoBox x={mx + 20} y={y + d - 9} z={13} w={7} d={5} h={1.4} color="#1f2a44" />
    </g>
  )
}

function RoomOps({ onActivate }: { onActivate: (h: Hotspot) => void }) {
  // 机房运维室（西间 · 青）
  const hs = screenById('monitor-ops')
  return (
    <g>
      {/* 空调（贴北墙高位） */}
      <IsoBox x={148} y={60} z={40} w={26} d={8} h={12} color="#ffffff" />
      {/* 服务器机柜 ×2 */}
      <IsoBox x={30} y={88} w={24} d={20} h={44} color="#7c8cf8" />
      <IsoBox x={60} y={88} w={24} d={20} h={44} color="#7c8cf8" />
      {/* LED 点阵（机柜南立面） */}
      {[0, 1].map((c) =>
        [0, 1, 2, 3].map((r) => (
          <circle
            key={`led-${c}-${r}`}
            cx={isoPoint(36 + c * 26, 108, 34 - r * 9)[0]}
            cy={isoPoint(36 + c * 26, 108, 34 - r * 9)[1]}
            r={2}
            fill={(c + r) % 3 === 0 ? '#e2e8f0' : '#22c55e'}
          />
        )),
      )}
      {/* 工位电脑（办公桌向出口方向挪，避开机柜；房间内唯一可点物） */}
      <Clickable hs={hs} at={isoPoint(155, 139, 20)} r={38} onActivate={onActivate}>
        <DeskWorkstation x={124} y={128} w={62} d={22} screenFill="#22d3ee" screenStroke="#0ea5b7" />
      </Clickable>
    </g>
  )
}

function RoomLis({ onActivate }: { onActivate: (h: Hotspot) => void }) {
  // 检验科（东间 · 绿）
  const hs = screenById('station-lis')
  return (
    <g>
      {/* 实验台 + 试管排 + 显微镜 + 离心机（台面） */}
      <IsoBox x={466} y={86} w={94} d={20} h={12} color="#ffffff" />
      {/* 试管 4 支（立在台面上，z 从台面顶起，避免穿模） */}
      {[0, 1, 2, 3].map((i) => (
        <IsoCyl key={`tube-${i}`} x={470 + i * 9} y={94} z={12} r={2.6} h={10} color={i % 2 ? '#ffb3c8' : '#7ee8c3'} />
      ))}
      {/* 显微镜（底座 + 载物台 + 立柱 + 镜臂 + 目镜） */}
      <IsoBox x={504} y={94} z={12} w={22} d={11} h={3} color="#dfe6f7" />
      <IsoBox x={510} y={96} z={15} w={10} d={7} h={1.6} color="#ffffff" />
      <IsoBox x={507} y={87} z={16} w={6} d={6} h={14} color="#a8b8dd" />
      <IsoBox x={505} y={95} z={28} w={15} d={9} h={4} color="#8fa3d9" />
      <IsoCyl x={509} y={99} z={32} r={1.7} h={5} color="#2f3550" />
      <IsoBox x={515} y={99} z={26} w={3.5} d={3.5} h={2} color="#2f3550" />
      {/* 离心机（像小冰箱：立式白机身方箱 + 前门缝 + 顶盖控制面板） */}
      <IsoBox x={536} y={88} z={12} w={22} d={17} h={26} color="#eef2fa" />
      <Panel points={southWallPanel(538, 548, 105, 14, 34)} fill="#dde7f5" stroke="#aebbd2" />
      <Panel points={eastWallPanel(558, 89, 105, 14, 34)} fill="#e6ecf7" stroke="#aebbd2" />
      <IsoBox x={537} y={89} z={38} w={20} d={15} h={4} color="#d7e2f2" />
      <circle cx={isoPoint(552, 90, 40.5)[0]} cy={isoPoint(552, 90, 40.5)[1]} r={1.6} fill="#0d9f6e" />
      <circle cx={isoPoint(556, 90, 40.5)[0]} cy={isoPoint(556, 90, 40.5)[1]} r={1.6} fill="#f59e0b" />
      {/* 检验工作站电脑（办公桌 + 显示器，房间内唯一可点物） */}
      <Clickable hs={hs} at={isoPoint(534, 156, 18)} r={34} onActivate={onActivate}>
        <DeskWorkstation x={506} y={146} w={56} d={20} screenFill="#2dd4a7" screenStroke="#0d9f6e" />
      </Clickable>
    </g>
  )
}

function RoomPacsOps({ onActivate }: { onActivate: (h: Hotspot) => void }) {
  // DR 影像室 · 操作间（西半）：立柱式平板探测器 + 检查床 + 床旁悬吊球管
  return (
    <g>
      {/* 立柱式平板探测器（贴西墙=机房侧，导轨 + 白色探测面板 + 提手，面板朝东对准检查床） */}
      <IsoBox x={214} y={114} w={8} d={24} h={52} color="#eef2fa" />
      <IsoBox x={220.5} y={115} w={3} d={4} h={46} color="#3f7f96" />
      <IsoBox x={220.5} y={133} w={3} d={4} h={46} color="#3f7f96" />
      <Panel points={eastWallPanel(222, 120, 132, 14, 44)} fill="#f4f7fb" stroke="#8fb0d9" />
      <IsoBox x={222} y={124} z={26} w={2.5} d={4} h={6} color="#3f7f96" />
      {/* 检查床（与探测器同一直线，床头朝西；青色台面 + 白枕头 + 白基座，参考图同款） */}
      <IsoBox x={262} y={121} w={20} d={10} h={14} color="#e8e4da" />
      <IsoBox x={240} y={115} z={14} w={64} d={22} h={6} color="#4f8ea8" />
      <IsoBox x={242} y={119} z={20} w={13} d={12} h={3} color="#f2f4f8" />
      {/* 悬吊球管（立柱在床尾旁，横臂悬到床右侧上方，球管出束朝床面/探测器） */}
      <IsoBox x={300} y={128} w={10} d={12} h={54} color="#e8e4da" />
      <IsoBox x={254} y={120} z={48} w={46} d={8} h={7} color="#cfd8e8" />
      <IsoBox x={258} y={117} z={39} w={18} d={12} h={9} color="#4a8fb8" />
      <IsoBox x={261} y={120} z={33} w={12} d={8} h={6} color="#3b82f6" />
    </g>
  )
}

function RoomPacsDivider({ currentStation }: { currentStation: StationId }) {
  // 操作间 / 办公室全高隔断墙（铅防护） + 朝办公室的铅玻璃观察窗（DR 激活时随房间一起透视）
  return (
    <g>
      <IsoBox
        x={314}
        y={60}
        w={8}
        d={144}
        h={80}
        color="#efe6d2"
        noHit
        opacity={currentStation === 'S4' ? 0.25 : undefined}
      />
      <Panel
        points={eastWallPanel(322, 150, 190, 12, 40)}
        fill="#cfe9fb"
        opacity={currentStation === 'S4' ? 0.2 : 0.55}
        stroke="#5b7fa6"
        style={{ pointerEvents: 'none' }}
      />
    </g>
  )
}

function RoomPacsOffice({ onActivate }: { onActivate: (h: Hotspot) => void }) {
  // DR 影像室 · 办公室（东半）：阅片工作站
  const hs = screenById('station-pacs')
  return (
    <g>
      <Clickable hs={hs} at={isoPoint(358, 168, 18)} r={34} onActivate={onActivate}>
        <DeskWorkstation x={330} y={158} w={56} d={20} screenFill="#60a5fa" screenStroke="#3b82f6" />
      </Clickable>
    </g>
  )
}

export default function IsoPlan({
  currentStation,
  onActivate,
}: {
  currentStation: StationId
  onActivate: (h: Hotspot) => void
}) {
  const view = stationById(currentStation).view

  return (
    <svg
      className="plan-svg"
      viewBox={`0 0 ${ISO_W} ${ISO_H}`}
      width={ISO_W}
      height={ISO_H}
      style={{ overflow: 'visible' }}
      role="img"
      aria-label="CodeCorridor 2.5D 展厅：等距沙盘，走廊与三个房间"
    >
      {/* 世界底色（融合视口底色） */}
      <rect x={-500} y={-400} width={1900} height={1500} fill="#e6eff9" />

      {/* ── 沙盘底板（含厚度侧边） ── */}
      <polygon points={poly([isoPoint(-20, 322), isoPoint(652, 322), isoPoint(652, 322, -14), isoPoint(-20, 322, -14)])} fill="#cdbfa2" />
      <polygon points={poly([isoPoint(652, -24), isoPoint(652, 322), isoPoint(652, 322, -14), isoPoint(652, -24, -14)])} fill="#dbd0b6" />
      <polygon points={floorDiamond(-20, -24, 672, 346)} fill="#f6efdf" stroke={INK} strokeWidth={2} />

      {/* ── 地板（房间延伸至隔墙根；随房间激活淡入淡出，门洞不漏色） ── */}
      <polygon points={floorDiamond(20, 60, 184, 144)} fill="#e3f2fd" stroke={INK} strokeWidth={1.5} opacity={currentStation === 'S3' ? 1 : 0} style={{ pointerEvents: 'none', transition: 'opacity .4s' }} />
      <polygon points={floorDiamond(212, 60, 212, 144)} fill="#e6f7ec" stroke={INK} strokeWidth={1.5} opacity={currentStation === 'S4' ? 1 : 0} style={{ pointerEvents: 'none', transition: 'opacity .4s' }} />
      <polygon points={floorDiamond(432, 60, 188, 144)} fill="#eae6f9" stroke={INK} strokeWidth={1.5} opacity={currentStation === 'S5' ? 1 : 0} style={{ pointerEvents: 'none', transition: 'opacity .4s' }} />
      <polygon points={floorDiamond(20, 214, 600, 76)} fill="#fdf3e3" stroke={INK} strokeWidth={1.5} />

      {/* ── 房间地板点击区（点击房间 → 激活该房间，淡出前墙展示内部） ── */}
      <RoomHit hs={hotspotById('door1')} floor={floorDiamond(20, 60, 184, 144)} onActivate={onActivate} />
      <RoomHit hs={hotspotById('door2')} floor={floorDiamond(212, 60, 212, 144)} onActivate={onActivate} />
      <RoomHit hs={hotspotById('door3')} floor={floorDiamond(432, 60, 188, 144)} onActivate={onActivate} />

      {/* ── 地坪区域标识：房间名刷在各自房间内的地板上，随房间激活淡入淡出 ── */}
      <g opacity={currentStation === 'S3' ? 1 : 0} style={{ pointerEvents: 'none', transition: 'opacity .4s' }}>
        <FloorLabel x={114} y={78} text="机房运维室" color="#0ea5b7" active={currentStation === 'S3'} size={11} spacing={0.6} />
        <FloorLabel x={114} y={89} text="ops-web" color="#0ea5b7" active={currentStation === 'S3'} size={7.5} spacing={0.5} />
      </g>
      <g opacity={currentStation === 'S4' ? 1 : 0} style={{ pointerEvents: 'none', transition: 'opacity .4s' }}>
        <FloorLabel x={280} y={78} text="DR 影像室" color="#3b82f6" active={currentStation === 'S4'} size={11} spacing={0.6} />
        <FloorLabel x={280} y={89} text="PACS" color="#3b82f6" active={currentStation === 'S4'} size={7.5} spacing={0.5} />
        <FloorLabel x={370} y={192} text="DR 办公室" color="#3b82f6" active={currentStation === 'S4'} size={9} spacing={0.5} />
      </g>
      <g opacity={currentStation === 'S5' ? 1 : 0} style={{ pointerEvents: 'none', transition: 'opacity .4s' }}>
        <FloorLabel x={572} y={132} text="检验科" color="#0d9f6e" active={currentStation === 'S5'} size={11} spacing={0.6} />
        <FloorLabel x={572} y={143} text="LIS" color="#0d9f6e" active={currentStation === 'S5'} size={7.5} spacing={0.5} />
      </g>
      <FloorLabel
        x={176}
        y={244}
        text="走廊"
        color="#b45309"
        active={['S0', 'S1', 'S6'].includes(currentStation)}
        size={16}
      />

      {/* ═══ 第一层：墙壳（全部墙体永远绘制在最底层；激活房间的墙淡出为 0.25 透视壳） ═══ */}
      {/* 北外墙 */}
      <IsoBox x={17} y={54} w={606} d={6} h={WALL_H} color={CREAM} noHit />
      {/* 西外墙（机房激活时淡出） */}
      <IsoBox x={14} y={54} w={6} d={242} h={WALL_H} color={CREAM} noHit opacity={currentStation === 'S3' ? 0.25 : undefined} />
      {/* 机房 / DR 隔墙（机房激活时淡出） */}
      <IsoBox x={204} y={54} w={8} d={153} h={WALL_H} color="#efe6d2" noHit opacity={currentStation === 'S3' ? 0.25 : undefined} />
      {/* DR / 检验科隔墙（DR / 检验科激活时淡出） */}
      <IsoBox
        x={424}
        y={54}
        w={8}
        d={153}
        h={WALL_H}
        color="#efe6d2"
        noHit
        opacity={currentStation === 'S4' || currentStation === 'S5' ? 0.25 : undefined}
      />
      {/* 东外墙（检验科激活时淡出） */}
      <IsoBox x={620} y={54} w={6} d={242} h={WALL_H} color={CREAM} noHit opacity={currentStation === 'S5' ? 0.25 : undefined} />
      {/* DR 操作间 / 办公室隔墙 + 铅玻璃（DR 激活时淡出） */}
      <RoomPacsDivider currentStation={currentStation} />
      {/* 房间/走廊隔墙（激活房间后该房前墙淡出为透视壳） */}
      {(
        [
          ['S3', 20, 62],
          ['S3', 118, 86],
          ['S4', 212, 58],
          ['S4', 306, 8],
          ['S4', 322, 66],
          ['S5', 432, 90],
          ['S5', 558, 62],
        ] as [StationId, number, number][]
      ).map(([own, x, w]) => (
        <IsoBox
          key={`wall-${x}`}
          x={x}
          y={206}
          w={w}
          d={8}
          h={WALL_H}
          color={CREAM}
          noHit
          opacity={own === currentStation ? 0.25 : undefined}
        />
      ))}
      {/* 各房间门（嵌在走廊隔墙上，随房间激活淡出）：机房 / DR 办公室 / 检验科 = 米色木门 */}
      {(
        [
          ['S3', 'ops', 83, 117],
          ['S4', 'office', 389, 423],
          ['S5', 'lis', 523, 557],
        ] as [StationId, string, number, number][]
      ).map(([own, k, x1, x2]) => (
        <g key={`door-${k}`} opacity={own === currentStation ? 0.25 : undefined} style={{ pointerEvents: 'none' }}>
          <Panel points={southWallPanel(x1, x2, 214, 1, 24)} fill="#e8dcc8" stroke="#a08c6a" />
          <circle cx={isoPoint(x2 - 6, 214, 12)[0]} cy={isoPoint(x2 - 6, 214, 12)[1]} r={1.6} fill="#8a6d4a" />
        </g>
      ))}
      <g opacity={currentStation === 'S4' ? 0.25 : undefined} style={{ pointerEvents: 'none' }}>
        {/* DR 操作间钢质防护门（银灰门板 + 门把手） */}
        <Panel points={southWallPanel(271.5, 304.5, 214, 1, 25)} fill="#9aa7b8" stroke="#4a5568" />
        <circle cx={isoPoint(298, 214, 12)[0]} cy={isoPoint(298, 214, 12)[1]} r={1.8} fill="#3d4757" />
        {/* 辐射警告（圆形黄底黑三叶，贴在钢门门板上，随门板透视变形） */}
        {(() => {
          const o = isoPoint(285, 214, 14)
          const blade = (i: number) => {
            const a1 = ((i * 120 - 24) * Math.PI) / 180
            const a2 = ((i * 120 + 24) * Math.PI) / 180
            const R = 4.6
            const r = 1.1
            return `M 0,0 L ${(Math.cos(a1) * R).toFixed(1)},${(Math.sin(a1) * R).toFixed(1)} A ${R} ${R} 0 0 1 ${(Math.cos(a2) * R).toFixed(1)},${(Math.sin(a2) * R).toFixed(1)} L ${(Math.cos(a2) * r).toFixed(1)},${(Math.sin(a2) * r).toFixed(1)} A ${r} ${r} 0 0 0 ${(Math.cos(a1) * r).toFixed(1)},${(Math.sin(a1) * r).toFixed(1)} Z`
          }
          return (
            <g transform={`matrix(0.866,0.5,0,1,${o[0].toFixed(1)},${o[1].toFixed(1)})`}>
              <circle r={6.5} fill="#fbd75b" stroke="#b45309" strokeWidth={1.2} />
              {[0, 1, 2].map((i) => (
                <path key={`rad-door-${i}`} d={blade(i)} fill="#2a2a2a" />
              ))}
            </g>
          )
        })()}
      </g>
      {/* 入口：嵌在西墙内面的绿色门框（随机房激活淡出） */}
      <g opacity={currentStation === 'S3' ? 0.25 : undefined} style={{ pointerEvents: 'none' }}>
        <Panel points={eastWallPanel(20, 246, 288, 0, 42)} fill="#c9ecd7" stroke="#0d9f6e" />
        <Panel points={eastWallPanel(19.6, 244, 290, 43, 55)} fill="#eaf7ef" stroke="#0d9f6e" />
        <text transform={eastTextMatrix(19.6, 281, 46.5)} fontSize={9} fontWeight={800} letterSpacing={1} fill="#0a7a55">
          入口
        </text>
      </g>
      {/* 出口：嵌在东墙内面的粉色门框（随检验科激活淡出） */}
      <g opacity={currentStation === 'S5' ? 0.25 : undefined} style={{ pointerEvents: 'none' }}>
        <Panel points={eastWallPanel(620, 246, 288, 0, 42)} fill="#f9d5e5" stroke="#f06ba8" />
        <Panel points={eastWallPanel(619.6, 244, 290, 43, 55)} fill="#fdeef4" stroke="#f06ba8" />
        <text transform={eastTextMatrix(619.6, 281, 46.5)} fontSize={9} fontWeight={800} letterSpacing={1} fill="#d6336c">
          出口
        </text>
      </g>

      {/* ═══ 第二层：走廊道具 ═══ */}
      {/* 顶灯带 */}
      <line
        x1={isoPoint(30, 252)[0]}
        y1={isoPoint(30, 252)[1]}
        x2={isoPoint(610, 252)[0]}
        y2={isoPoint(610, 252)[1]}
        stroke="#ffd166"
        strokeWidth={2.5}
        strokeDasharray="9 6"
        strokeLinecap="round"
        opacity={0.9}
      />
      {/* 走廊杂志架（笔记手册 / UI 组件库；点击翻开书本阅读，走廊里唯一可点物） */}
      <Clickable hs={screenById('magazine')} at={isoPoint(444, 224, 16)} r={30} onActivate={onActivate}>
        <IsoBox x={430} y={217} w={4} d={12} h={30} color="#8a6844" />
        <IsoBox x={454} y={217} w={4} d={12} h={30} color="#8a6844" />
        <IsoBox x={430} y={216} w={28} d={3} h={30} color="#9c7a54" />
        <IsoBox x={434} y={219} w={20} d={9} h={3} color="#a5825f" />
        <IsoBox x={434} y={219} z={10} w={20} d={9} h={2.5} color="#a5825f" />
        <IsoBox x={434} y={219} z={20} w={20} d={9} h={2.5} color="#a5825f" />
        {(
          ['#e05656', '#4a8fb8', '#2dd4a7', '#f59e0b', '#8b7cff'] as const
        ).map((c, i) => (
          <IsoBox key={`bk-a-${i}`} x={435.5 + i * 3.7} y={220} z={12.5} w={3} d={7} h={7} color={c} />
        ))}
        {(
          ['#f59e0b', '#8b7cff', '#e05656', '#2dd4a7', '#4a8fb8'] as const
        ).map((c, i) => (
          <IsoBox key={`bk-b-${i}`} x={435.5 + i * 3.7} y={220} z={22.5} w={3} d={7} h={7} color={c} />
        ))}
        <IsoBox x={436} y={221} z={3} w={9} d={7} h={1.6} color="#e05656" />
        <IsoBox x={437.5} y={221.5} z={4.6} w={9} d={7} h={1.6} color="#4a8fb8" />
      </Clickable>
      {/* 走廊南矮墙（最前景） */}
      <IsoBox x={20} y={290} w={600} d={6} h={26} color={CREAM} />

      {/* ═══ 第三层：房间内部（渲染优先度最高，永远压在墙体之上） ═══
          默认全部 opacity 0（房间关闭，只见墙壳）；点击房间激活后该房内部整体淡入，
          同时该房四周墙体已在第一层淡出为 0.25 —— 主流等距游戏的开房表现。 */}
      <g
        opacity={currentStation === 'S3' ? 1 : 0}
        style={{ pointerEvents: currentStation === 'S3' ? undefined : 'none', transition: 'opacity .4s' }}
      >
        <RoomOps onActivate={onActivate} />
      </g>
      <g
        opacity={currentStation === 'S4' ? 1 : 0}
        style={{ pointerEvents: currentStation === 'S4' ? undefined : 'none', transition: 'opacity .4s' }}
      >
        <RoomPacsOps onActivate={onActivate} />
        <RoomPacsOffice onActivate={onActivate} />
      </g>
      <g
        opacity={currentStation === 'S5' ? 1 : 0}
        style={{ pointerEvents: currentStation === 'S5' ? undefined : 'none', transition: 'opacity .4s' }}
      >
        <RoomLis onActivate={onActivate} />
      </g>
    </svg>
  )
}

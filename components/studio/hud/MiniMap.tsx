'use client'

import type { CSSProperties } from 'react'
import { stationById, STATIONS, type StationId } from '@/content/stations'

// 地图 = 与等距沙盘 / 3D 场景同一张平面图：三间房并排、共用实墙分隔（8px 墙），
// 南侧一条贯通走廊，房间与走廊之间是一道带三处门洞的隔墙——房间之间没有任何空档。
// 整间房都是点击热区：点房间任意位置（含房名）即飞到该房间站位；
// 走廊站位点（入口 / UI 库 / 结语）保留可点击飞行、不带文字，hover 有完整站位名提示。
interface Room {
  id: StationId
  x: number
  w: number
  fill: string
  label: string
  accent: string
}

const ROOMS: Room[] = [
  { id: 'S3', x: 26, w: 178, fill: '#e3f2fd', label: '机房', accent: '#0ea5b7' },
  { id: 'S4', x: 212, w: 212, fill: '#eae6f9', label: 'DR 室', accent: '#3b82f6' },
  { id: 'S5', x: 432, w: 182, fill: '#e6f7ec', label: '检验科', accent: '#0d9f6e' },
  { id: 'S7', x: 628, w: 152, fill: '#fdf3e0', label: '体检中心', accent: '#f59e0b' },
]

const ROOM_Y = 66
const ROOM_H = 140
const DOORS = [100, 320, 540, 698]

interface Props {
  current: StationId
  visited: StationId[]
  onNavigate: (id: StationId) => void
}

// 右下角小地图（3D 展厅地图导航）：俯视轮廓（贯通走廊 + 3 间共墙房间 + 门洞）+ 站位点。
// 坐标直接取 stations.ts 的 world 布局（1m=20px），与 2.5D 沙盘 / 3D 场景同源；
// 房间配色沿用展厅主题淡色，视觉呼应。
// 交互：点房间任意位置或站位点 → onNavigate 飞行；当前房间描边高亮，已访问站点绿色填充。
export default function MiniMap({ current, visited, onNavigate }: Props) {
  return (
    <div className="hud-map" role="navigation" aria-label="展厅地图导航">
      <div className="hud-map-title">展厅地图</div>
      <svg
        className="hud-map-svg"
        viewBox="0 48 810 252"
        width={300}
        height={120}
        role="img"
        aria-label={`展厅地图：当前位置 ${stationById(current).label}`}
      >
        <defs>
          <clipPath id="mm-building">
            <rect x={20} y={60} width={778} height={230} rx={10} />
          </clipPath>
        </defs>

        <g clipPath="url(#mm-building)">
          {/* 墙体底色：整栋是一个围合体，房间只由墙隔开，墙外没有空档 */}
          <rect x={20} y={60} width={778} height={230} className="mm-wall" />

          {/* 三间房：地板铺到墙根，相邻房间共用一道 8px 实墙；整块可点 */}
          {ROOMS.map((r) => {
            const on = current === r.id
            return (
              <g
                key={r.id}
                className={`mm-room-hit${on ? ' active' : ''}`}
                style={{ '--mm-accent': r.accent } as CSSProperties}
                onClick={() => onNavigate(r.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onNavigate(r.id)
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`前往 ${stationById(r.id).label}`}
              >
                <title>{stationById(r.id).label}</title>
                <rect x={r.x} y={ROOM_Y} width={r.w} height={ROOM_H} fill={r.fill} className="mm-floor" />
                <rect x={r.x} y={ROOM_Y} width={r.w} height={ROOM_H} className="mm-room-hover" />
                <rect x={r.x} y={ROOM_Y} width={r.w} height={ROOM_H} className="mm-room-ring" />
                <text x={r.x + r.w / 2} y={176} className="mm-area">
                  {r.label}
                </text>
              </g>
            )
          })}

          {/* 走廊：南侧贯通，与三间房同宽；整条走廊同样可点，飞到走廊中段（S1） */}
          <g
            className={`mm-room-hit${['S0', 'S1', 'S6'].includes(current) ? ' active' : ''}`}
            style={{ '--mm-accent': '#5b6cff' } as CSSProperties}
            onClick={() => onNavigate('S1')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onNavigate('S1')
              }
            }}
            tabIndex={0}
            role="button"
            aria-label={`前往 ${stationById('S1').label}`}
          >
            <title>{stationById('S1').label}</title>
            <rect x={26} y={214} width={766} height={70} className="mm-corridor" />
            <rect x={26} y={214} width={766} height={70} className="mm-room-hover" />
            <rect x={26} y={214} width={766} height={70} className="mm-room-ring" />
            <text x={196} y={256} className="mm-area">
              走廊
            </text>
          </g>

          {/* 房间↔走廊隔墙上的三处门洞：白色开口切断两侧墙线，读作门 */}
          {DOORS.map((x) => (
            <rect key={`door-${x}`} x={x - 16} y={206} width={32} height={8} className="mm-door" />
          ))}
        </g>

        {/* 建筑外轮廓（压在裁剪边缘，圆角干净） */}
        <rect x={20} y={60} width={778} height={230} rx={10} className="mm-outline" />

        {/* 站位点（数据同源：view.x/y；纯圆点，hover 提示完整站位名） */}
        {STATIONS.map((s) => {
          const isCur = s.id === current
          const seen = visited.includes(s.id)
          return (
            <g key={s.id} className="mm-station" onClick={() => onNavigate(s.id)}>
              <title>{s.label}</title>
              <circle cx={s.view.x} cy={s.view.y} r={14} className="mm-hit" />
              {isCur && <circle cx={s.view.x} cy={s.view.y} r={10} className="mm-pulse" />}
              <circle
                cx={s.view.x}
                cy={s.view.y}
                r={isCur ? 5.5 : 4}
                className={`mm-dot ${isCur ? 'cur' : seen ? 'seen' : ''}`}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

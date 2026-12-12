// 导览员寻路：固定拓扑（房间 → 门洞 → 走廊 → 门洞 → 房间）。
// 场景里房间与走廊只由 5 个门洞相连、房间之间被隔墙完全隔开，所以不需要通用 A*——
// 用确定的途经点序列更可验证，也彻底杜绝"直线穿墙"。世界米坐标，1m=20px。

export type Pt = [number, number]

type Rect = {
  id: string
  x1: number
  x2: number
  z1: number
  z2: number
  /** 该房间通走廊的门洞 x 中心；走廊本身无门 */
  doorX: number
}

// 与 Building.tsx 的房间地板 / 走廊地板 / 门洞坐标同源：
// 房间地板 z3.0–10.3，走廊 z10.7–14.5，门洞中心 z10.5。
const ROOMS: Rect[] = [
  { id: 'ops', x1: 1.0, x2: 10.2, z1: 3.0, z2: 10.3, doorX: 5.0 }, // 门洞 4.1–5.9
  { id: 'dr-ops', x1: 10.6, x2: 15.7, z1: 3.0, z2: 10.3, doorX: 14.4 }, // 铅门 13.5–15.3
  { id: 'dr-rep', x1: 16.1, x2: 21.2, z1: 3.0, z2: 10.3, doorX: 20.3 }, // 门洞 19.4–21.2
  { id: 'lis', x1: 21.6, x2: 31.0, z1: 3.0, z2: 10.3, doorX: 27.0 }, // 门洞 26.1–27.9
  { id: 'check', x1: 31.4, x2: 39.0, z1: 3.0, z2: 10.3, doorX: 34.9 }, // 门洞 34.0–35.8
]
const CORRIDOR: Rect = { id: 'cor', x1: 1.0, x2: 39.0, z1: 10.7, z2: 14.5, doorX: NaN }
const RECTS = [...ROOMS, CORRIDOR]

// 门洞穿越点：门内（房间侧）与门外（走廊侧）。两点 x 都取门洞中心，连线必穿洞心、不碰墙。
const DOOR_IN_Z = 9.85 // 房间侧（房间可走到 z10.3）
const DOOR_OUT_Z = 11.15 // 走廊侧（走廊从 z10.7 起）
const EDGE = 0.15 // 吸附时离墙留一点边距，避免贴墙穿模

function inside(x: number, z: number, r: Rect): boolean {
  return x >= r.x1 + EDGE && x <= r.x2 - EDGE && z >= r.z1 + EDGE && z <= r.z2 - EDGE
}

function clampTo(x: number, z: number, r: Rect): Pt {
  return [
    Math.min(r.x2 - EDGE, Math.max(r.x1 + EDGE, x)),
    Math.min(r.z2 - EDGE, Math.max(r.z1 + EDGE, z)),
  ]
}

/** 把点击点吸附到最近的可走矩形（房间 ×5 + 走廊 ×1）。点落在墙上/墙外台座也不会走进墙里。 */
function snap(x: number, z: number): { p: Pt; rect: Rect } {
  const direct = RECTS.find((r) => inside(x, z, r))
  if (direct) return { p: [x, z], rect: direct }

  let best = CORRIDOR
  let bestP: Pt = clampTo(x, z, CORRIDOR)
  let bestD = Math.hypot(bestP[0] - x, bestP[1] - z)
  for (const r of RECTS) {
    const p = clampTo(x, z, r)
    const d = Math.hypot(p[0] - x, p[1] - z)
    if (d < bestD) {
      bestD = d
      best = r
      bestP = p
    }
  }
  return { p: bestP, rect: best }
}

/**
 * 规划从 from 到 to 的途经点（不含起点，末点为吸附后的目标）。
 * 同区直达；跨房间必经走廊、逐门洞进出；邻房不能横穿隔墙。
 */
export function routePath(from: Pt, to: Pt): Pt[] {
  const a = snap(from[0], from[1])
  const b = snap(to[0], to[1])
  // 起点吸附点也要走：若 from 落在墙里，a.p 是墙外的可走点，必须先走到它再规划，
  // 否则第一段仍从墙里的坐标出发会穿墙。
  const start: Pt = a.p
  const sameRoom = a.rect === b.rect
  const aCorridor = a.rect.id === 'cor'
  const bCorridor = b.rect.id === 'cor'

  if (sameRoom) {
    // 同房间也要先把吸附位移走掉（点击点原来在墙里）
    const needSnap = Math.hypot(start[0] - from[0], start[1] - from[1]) > 0.01
    return needSnap ? [start, b.p] : [b.p]
  }

  const path: Pt[] = []
  // 起点若被吸附过（原来在墙里/墙外），先走到可走点
  if (Math.hypot(start[0] - from[0], start[1] - from[1]) > 0.01) path.push(start)
  // 起点房间 → 出自己的门进走廊
  if (!aCorridor) {
    path.push([a.rect.doorX, Math.min(DOOR_IN_Z, a.rect.z2 - EDGE)])
    path.push([a.rect.doorX, Math.max(DOOR_OUT_Z, CORRIDOR.z1 + EDGE)])
  }
  // 走廊 → 进目标房间（若目标是房间）
  if (!bCorridor) {
    path.push([b.rect.doorX, Math.max(DOOR_OUT_Z, CORRIDOR.z1 + EDGE)])
    path.push([b.rect.doorX, Math.min(DOOR_IN_Z, b.rect.z2 - EDGE)])
  }
  path.push(b.p)
  return path
}

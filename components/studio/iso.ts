// 等距（2.5D）投影与图形 helpers。
// 世界平面坐标沿用 2D 版约定（x 向东、y 向南，620×300px，1m = 20px），z 为高度（向上，px）。
// 投影：sx = (x - y) · cos30°，sy = (x + y) · sin30° − z。可见面：顶面 + 东面 + 南面（观察者在东南上空）。

export const ISO_W = 820
export const ISO_H = 560
export const ISO_OX = 290
export const ISO_OY = 78
const KX = 0.866
const KY = 0.5

export type P2 = [number, number]

// 世界点 → 等距屏幕点（不含画布原点偏移，用于镜头焦点换算）
export function isoRaw(x: number, y: number, z = 0): P2 {
  return [(x - y) * KX, (x + y) * KY - z]
}

// 世界点 → 画布内等距屏幕点（含偏移）
export function isoPoint(x: number, y: number, z = 0): P2 {
  const [sx, sy] = isoRaw(x, y, z)
  return [sx + ISO_OX, sy + ISO_OY]
}

// 站位镜头焦点（画布内屏幕坐标）：把 2D 站位平面坐标换算为等距屏幕坐标
export function focusOf(x: number, y: number): P2 {
  const [sx, sy] = isoRaw(x, y)
  return [sx + ISO_OX, sy + ISO_OY]
}

// 颜色明暗：f > 1 提亮（顶面），f < 1 压暗（侧面）
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)))
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

export function poly(pts: P2[]): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
}

export interface BoxFaces {
  top: string
  east: string
  south: string
}

// 等距长方体三个可见面的 polygon points：
// top = 顶面（提亮），east = x+w 侧面（原色），south = y+d 侧面（压暗）
export function isoBoxFaces(x: number, y: number, z: number, w: number, d: number, h: number): BoxFaces {
  const t = (px: number, py: number, pz: number) => isoPoint(px, py, pz)
  return {
    top: poly([t(x, y, z + h), t(x + w, y, z + h), t(x + w, y + d, z + h), t(x, y + d, z + h)]),
    east: poly([t(x + w, y, z), t(x + w, y + d, z), t(x + w, y + d, z + h), t(x + w, y, z + h)]),
    south: poly([t(x, y + d, z), t(x + w, y + d, z), t(x + w, y + d, z + h), t(x, y + d, z + h)]),
  }
}

// 北墙内立面（贴 y = wy 平面的板，法线朝南=朝观察者）：x1~x2 宽、z1~z2 高
export function northWallPanel(x1: number, x2: number, wy: number, z1: number, z2: number): string {
  return poly([
    isoPoint(x1, wy, z1),
    isoPoint(x2, wy, z1),
    isoPoint(x2, wy, z2),
    isoPoint(x1, wy, z2),
  ])
}

// 南墙内立面（贴 y = wy 平面，同形；用于走廊南墙海报/屏幕）
export const southWallPanel = northWallPanel

// 竖直立面（贴 x = wx 平面，法线朝东）：y1~y2 宽、z1~z2 高
export function eastWallPanel(wx: number, y1: number, y2: number, z1: number, z2: number): string {
  return poly([
    isoPoint(wx, y1, z1),
    isoPoint(wx, y2, z1),
    isoPoint(wx, y2, z2),
    isoPoint(wx, y1, z2),
  ])
}

// 水平地面菱形（z 平面矩形）
export function floorDiamond(x: number, y: number, w: number, d: number, z = 0): string {
  return poly([isoPoint(x, y, z), isoPoint(x + w, y, z), isoPoint(x + w, y + d, z), isoPoint(x, y + d, z)])
}

// 文字贴等距南立面（y = wy 平面）的 SVG matrix：文字局部坐标 (u 沿世界 x，v 沿世界 z 向下)
// 返回 transform 字符串，配合 <text x=0 y=0> 使用，锚点为 (wx, wy, wz)
export function southTextMatrix(wx: number, wy: number, wz: number): string {
  const o = isoPoint(wx, wy, wz)
  const ux = isoPoint(wx + 20, wy, wz)
  const vy = isoPoint(wx, wy, wz - 20)
  const a = (ux[0] - o[0]) / 20
  const b = (ux[1] - o[1]) / 20
  const c = (vy[0] - o[0]) / 20
  const d = (vy[1] - o[1]) / 20
  return `matrix(${a.toFixed(4)},${b.toFixed(4)},${c.toFixed(4)},${d.toFixed(4)},${o[0].toFixed(1)},${o[1].toFixed(1)})`
}

// 文字贴竖直立面（x = wx 平面，法线朝东，如西墙内面/东端门框）的 SVG matrix：
// 字排方向沿世界 -y（从室内看向西墙时的「右」），字身高度沿 -z，保证不镜像、不上下颠倒
export function eastTextMatrix(wx: number, wy: number, wz: number): string {
  const o = isoPoint(wx, wy, wz)
  const uy = isoPoint(wx, wy - 20, wz)
  const vy = isoPoint(wx, wy, wz - 20)
  const a = (uy[0] - o[0]) / 20
  const b = (uy[1] - o[1]) / 20
  const c = (vy[0] - o[0]) / 20
  const d = (vy[1] - o[1]) / 20
  return `matrix(${a.toFixed(4)},${b.toFixed(4)},${c.toFixed(4)},${d.toFixed(4)},${o[0].toFixed(1)},${o[1].toFixed(1)})`
}

// 文字贴地面（z 平面，如地坪漆字/区域标识）的 SVG matrix：
// 局部 u 沿世界 +x（字排方向），v 沿世界 +y（字身高度方向，负 v = 朝北/朝上）
export function floorTextMatrix(wx: number, wy: number, wz = 0): string {
  const o = isoPoint(wx, wy, wz)
  const ux = isoPoint(wx + 20, wy, wz)
  const vy = isoPoint(wx, wy + 20, wz)
  const a = (ux[0] - o[0]) / 20
  const b = (ux[1] - o[1]) / 20
  const c = (vy[0] - o[0]) / 20
  const d = (vy[1] - o[1]) / 20
  return `matrix(${a.toFixed(4)},${b.toFixed(4)},${c.toFixed(4)},${d.toFixed(4)},${o[0].toFixed(1)},${o[1].toFixed(1)})`
}

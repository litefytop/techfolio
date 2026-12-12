// 相机站位表 · 2D/2.5D 展厅共用（走廊 + 3 房间，蓝图 02 布局语义）。
// 世界坐标：1m = 20px，世界 620×300。房间在上方（y 60~210）、走廊在下方（y 210~290）。
// 叙事动线：西端入口 → 走廊中段 UI 库（Litefy）→ 房间1 机房(ops-web) → 房间2 DR(PACS) → 房间3 检验科(LIS) → 房间4 体检中心(公卫体检) → 东端结语。
// 移动方式：点击热点/导航 → 镜头平滑飞行（2D/2.5D 为 CSS transform 过渡，3D 为相机插值），无自由行走。

export type StationId = 'S0' | 'S1' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7'

export interface Station {
  id: StationId
  label: string // HUD 显示名
  view: { x: number; y: number; zoom: number } // 镜头中心（世界 px）与缩放
}

export const STATIONS: Station[] = [
  { id: 'S0', label: '走廊入口', view: { x: 322, y: 168, zoom: 1.38 } },
  // S1 是报刊架自己的机位：焦点必须落在架子上（世界 px 444,224 = 22.2m,11.2m），
  // 不能再落在走廊中段（那会让"点杂志"看起来只是退到走廊）。
  { id: 'S1', label: '报刊架 · 文档站', view: { x: 444, y: 224, zoom: 4.6 } },
  { id: 'S3', label: '机房运维室 · ops-web', view: { x: 100, y: 135, zoom: 2.3 } },
  { id: 'S4', label: 'DR 报告室 · PACS', view: { x: 373, y: 135, zoom: 2.3 } },
  { id: 'S5', label: '检验科 · LIS', view: { x: 540, y: 135, zoom: 2.3 } },
  { id: 'S7', label: '体检中心 · 公卫体检', view: { x: 704, y: 135, zoom: 2.3 } },
  { id: 'S6', label: '结语墙', view: { x: 760, y: 252, zoom: 2.4 } },
]

export const stationById = (id: StationId): Station => STATIONS.find((s) => s.id === id)!

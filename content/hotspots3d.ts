// 3D 展厅交互热点表：复用 2D 版热点元数据（id/label/overlay/theme/card），仅补充三维坐标。
// 坐标与 stations3d 的世界一致（1 单位 = 1 米）。房间顺序：机房西 / DR(PACS) 中 / 检验科(LIS) 东；UI 库电视在走廊中段 x=0。

import { HOTSPOTS, type Hotspot } from './hotspots'

export interface Hotspot3D extends Hotspot {
  pos3: [number, number, number]
}

const POS3: Record<string, [number, number, number]> = {
  tv: [0, 1.85, 7.7],
  door1: [-8.5, 1.7, 3.05],
  door2: [0, 1.7, 3.05],
  door3: [8.5, 1.7, 3.05],
  'monitor-ops': [-9, 1.42, -3.45],
  led: [-11.3, 2.0, -3.55],
  'station-pacs': [0.5, 1.45, -3.95],
  'station-lis': [6.2, 1.5, -1.6],
  lightbox: [1.2, 1.9, -4.3],
  end: [12.8, 1.9, 5.3],
}

export const HOTSPOTS_3D: Hotspot3D[] = HOTSPOTS.map((h) => ({
  ...h,
  pos3: POS3[h.id] ?? [0, 1.6, 5],
}))

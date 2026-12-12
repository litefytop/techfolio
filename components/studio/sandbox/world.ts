// 双点医院式 3D 沙盘 · 世界坐标与遮挡分区（蓝图 docs/studio-blueprint.md）
// 平面图 px → 3D 米（1m = 20px），与 stations.ts / hotspots.ts 同源：wx/wz 直接换算。
// 房间永远可见（家具常驻）；墙体按"是否挡住相机到分区采样点的视线"动态淡出（TPH 做法）。

import * as THREE from 'three'

export const S = 1 / 20
export const wx = (px: number) => px * S
export const wz = (py: number) => py * S

export const WALL_H = 2.8
export const WALL_T = 0.2

export const WALL_COLOR = '#f7f1e6'
export const DIVIDER_COLOR = '#efe6d2'

export type ZoneId = 'S3' | 'S4' | 'S5' | 'S7' | 'COR'

// 遮挡检测分区：相机 → 采样点连线命中的墙淡出（每区 3 个采样点：中心 + 对角，避免单射线漏判）
export const ZONES: { id: ZoneId; samples: [number, number, number][] }[] = [
  {
    id: 'S3',
    samples: [
      [wx(112), 1.3, wz(132)],
      [wx(40), 1.3, wz(80)],
      [wx(180), 1.3, wz(190)],
    ],
  },
  {
    // DR 两间（操作间 10.6–15.7 / 报告室 16.1–21.2）：采样点落在两间中心，任一被挡都淡墙
    id: 'S4',
    samples: [
      [wx(300), 1.3, wz(132)],
      [wx(240), 1.3, wz(80)],
      [wx(440), 1.3, wz(190)],
    ],
  },
  {
    id: 'S5',
    samples: [
      [wx(526), 1.3, wz(132)],
      [wx(450), 1.3, wz(80)],
      [wx(600), 1.3, wz(190)],
    ],
  },
  {
    id: 'S7',
    samples: [
      [wx(704), 1.3, wz(132)],
      [wx(648), 1.3, wz(84)],
      [wx(764), 1.3, wz(188)],
    ],
  },
  {
    id: 'COR',
    samples: [
      [wx(320), 1.3, wz(252)],
      [wx(60), 1.3, wz(240)],
      [wx(580), 1.3, wz(262)],
    ],
  },
]

// 地板出口指引（「出口 →」刷在地坪上，替代门上那枚 3D 箭头；箭头默认朝 +x，即东门方向）
export function exitArrowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 720
  c.height = 240
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  const ink = '#b91c1c'
  g.fillStyle = ink
  g.font = 'bold 104px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText('出口', 14, 122)
  // 实心箭头（尾部粗杆 + 尖头），朝 +x
  g.beginPath()
  g.moveTo(238, 88)
  g.lineTo(488, 88)
  g.lineTo(488, 40)
  g.lineTo(676, 122)
  g.lineTo(488, 204)
  g.lineTo(488, 156)
  g.lineTo(238, 156)
  g.closePath()
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 4
  return t
}

// 圆形辐射警告贴图（黄底黑三叶，贴 DR 钢门）
export function radTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fbd75b'
  g.beginPath()
  g.arc(64, 64, 60, 0, Math.PI * 2)
  g.fill()
  g.lineWidth = 6
  g.strokeStyle = '#b45309'
  g.stroke()
  g.fillStyle = '#2a2a2a'
  for (let i = 0; i < 3; i++) {
    const a0 = ((i * 120 - 26) * Math.PI) / 180
    const a1 = ((i * 120 + 26) * Math.PI) / 180
    g.beginPath()
    g.moveTo(64, 64)
    g.arc(64, 64, 46, a0, a1)
    g.closePath()
    g.fill()
  }
  g.fillStyle = '#2a2a2a'
  g.beginPath()
  g.arc(64, 64, 10, 0, Math.PI * 2)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 4
  return t
}

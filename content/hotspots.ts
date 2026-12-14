// 交互热点表（蓝图 02.4 语义）：点击热点/标签 → 镜头 flyTo(station) → 到位后按 overlay 映射打开浮层。
// 动线与房间顺序：入口 → 走廊中段 UI 库 → 房间1 机房(ops-web) → 房间2 DR(PACS) → 房间3 检验科(LIS) → 结语。
// pos 为平面图世界坐标（px，1m=20px），2D/2.5D 共用（2.5D 由 iso.ts 投影）。
// card:* 为「小浮层卡」热点：不进详情浮层，只弹一句话卡片。

import type { StationId } from './stations'
import type { ProjectId } from './projects'

export type OverlayRef = ProjectId | 'card:led' | 'card:lightbox' | 'card:end' | 'magazine' | 'profile'

export interface Hotspot {
  id: string
  label: string // 悬停标签
  pos: [number, number] // 平面图世界坐标
  station: StationId // 点击后镜头飞往的站位
  overlay?: OverlayRef // 到位后打开的浮层（缺省 = 纯站位飞行）
  theme: string
  card?: { title: string; text: string } // 小浮层卡内容（占位）
}

export const HOTSPOTS: Hotspot[] = [
  {
    id: 'tv',
    label: 'Litefy UI · 组件库',
    pos: [320, 284],
    station: 'S1',
    overlay: 'litefy',
    theme: '#8b7cff',
  },
  {
    id: 'magazine',
    label: '开发文档 · UI 组件库',
    pos: [444, 224],
    station: 'S1',
    overlay: 'magazine',
    theme: '#b45309',
  },
  { id: 'door1', label: '机房运维室 · ops-web', pos: [100, 210], station: 'S3', theme: '#0ea5b7' },
  { id: 'door2', label: 'DR 影像室 · PACS', pos: [320, 210], station: 'S4', theme: '#3b82f6' },
  { id: 'door3', label: '检验科 · LIS', pos: [540, 210], station: 'S5', theme: '#0d9f6e' },
  { id: 'door4', label: '体检中心 · 公卫体检', pos: [700, 210], station: 'S7', theme: '#f59e0b' },
  {
    id: 'monitor-ops',
    label: 'ops-web · 内网运维平台',
    pos: [135, 158],
    station: 'S3',
    overlay: 'ops-web',
    theme: '#0ea5b7',
  },
  {
    id: 'led',
    label: 'SNMP 监控 · 端口状态灯',
    pos: [52, 108],
    station: 'S3',
    overlay: 'card:led',
    theme: '#22c55e',
    card: {
      title: '机柜 LED · 占位',
      text: '将展示：端口面板实时状态映射到 LED 颜色（绿=up / 灰=down），与 SVG 端口面板同源。',
    },
  },
  {
    id: 'station-pacs',
    label: 'PACS · 影像服务',
    pos: [320, 132],
    station: 'S4',
    overlay: 'pacs',
    theme: '#3b82f6',
  },
  {
    id: 'station-lis',
    label: 'LIS · 检验服务',
    pos: [540, 132],
    station: 'S5',
    overlay: 'lis',
    theme: '#0d9f6e',
  },
  {
    id: 'station-checkup',
    label: '体检中心 · 公卫体检',
    pos: [706, 132],
    station: 'S7',
    overlay: 'checkup',
    theme: '#f59e0b',
  },
  {
    id: 'lightbox',
    label: 'DICOM 测试影像（脱敏）',
    pos: [367, 80],
    station: 'S4',
    overlay: 'card:lightbox',
    theme: '#60a5fa',
    card: {
      title: '观片灯箱 · 占位',
      text: '将展示 2~3 张脱敏 DICOM 测试影像说明（公开测试影像/自造假影像，禁用真实患者数据）。',
    },
  },
  {
    id: 'guide',
    label: '关于我 · 点击了解作者',
    pos: [140, 256], // 走廊西段 x=7m(z=12.8m)，进门即见；与导览员 mesh 同址
    station: 'S0',
    overlay: 'profile',
    theme: '#7c6cff',
  },
  {
    id: 'end',
    label: '技术集入口',
    pos: [782, 250],
    station: 'S6',
    overlay: 'card:end',
    theme: '#f06ba8',
    card: {
      title: '从这里回到技术集',
      text: '技术集主页有五个作品的索引、构建轨迹与技术栈；组件库文档站在 litefy.top。',
    },
  },
]

// 2.5D 场景的可点物体：只保留「电脑/屏幕」这类设备本体（设备上的圆点与文字 pill 全部移除）。
// 点击工位电脑 = 镜头飞到该房间 + 弹出一块电脑屏幕播放该项目；机柜、门牌、灯箱、结语门不再单独可点。
export const SCREENS: Hotspot[] = HOTSPOTS.filter((h) =>
  ['monitor-ops', 'station-pacs', 'station-lis', 'station-checkup', 'tv', 'magazine'].includes(h.id),
)

export const screenById = (id: string): Hotspot => SCREENS.find((h) => h.id === id)!

export const hotspotById = (id: string): Hotspot => HOTSPOTS.find((h) => h.id === id)!


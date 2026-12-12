// 3D 展厅相机站位表（/studio3d · 与 2D/2.5D 共用 S0~S6 站位 id，名称来自 stations.ts）
// 世界坐标：1 单位 = 1 米。走廊 x ∈ [-13, 13]，z ∈ [3, 8]；房间在北侧 z ∈ [-4.5, 2.9]。
// 叙事动线：西端入口 → 走廊中段 UI 库（电视 x=0）→ 房间1 机房(ops-web，西) → 房间2 DR(PACS，中) → 房间3 检验科(LIS，东) → 东端结语。
// 相机 = 定点轨道相机：pos/look 定义站位，orbit 限定到位后的小范围环绕/缩放幅度（无 WASD 行走）。

import { stationById, type StationId } from './stations'

export interface Station3D {
  id: StationId
  pos: [number, number, number] // 相机位置
  look: [number, number, number] // 注视点
  orbit: {
    yaw: [number, number] // 水平环绕限幅（弧度，相对站位基准朝向）
    pitch: [number, number] // 俯仰限幅
    dist: [number, number] // 距离倍率（相对站位基准距离）
  }
}

export const STATIONS_3D: Station3D[] = [
  {
    id: 'S0',
    pos: [-11.8, 1.65, 4.4],
    look: [0, 1.5, 5.6],
    orbit: { yaw: [-0.5, 0.5], pitch: [-0.12, 0.14], dist: [0.85, 1.3] },
  },
  {
    id: 'S1',
    pos: [2.6, 1.65, 5.5],
    look: [0, 1.75, 7.8],
    orbit: { yaw: [-0.4, 0.4], pitch: [-0.1, 0.12], dist: [0.85, 1.35] },
  },
  {
    id: 'S3',
    pos: [-6.2, 1.65, 1.5],
    look: [-9.6, 1.2, -2.4],
    orbit: { yaw: [-0.5, 0.5], pitch: [-0.12, 0.14], dist: [0.85, 1.3] },
  },
  {
    id: 'S4',
    pos: [-1.2, 1.65, 0.6],
    look: [0.9, 1.25, -2.9],
    orbit: { yaw: [-0.5, 0.5], pitch: [-0.12, 0.14], dist: [0.85, 1.3] },
  },
  {
    id: 'S5',
    pos: [5.4, 1.65, 0.9],
    look: [10.4, 1.35, -3.0],
    orbit: { yaw: [-0.5, 0.5], pitch: [-0.12, 0.14], dist: [0.85, 1.3] },
  },
  {
    id: 'S6',
    pos: [10.4, 1.6, 5.4],
    look: [12.9, 1.9, 5.2],
    orbit: { yaw: [-0.4, 0.4], pitch: [-0.12, 0.14], dist: [0.85, 1.3] },
  },
]

export const station3dById = (id: StationId): Station3D => STATIONS_3D.find((s) => s.id === id)!
export const station3dLabel = (id: StationId): string => stationById(id).label

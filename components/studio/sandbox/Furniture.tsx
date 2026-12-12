'use client'

import * as THREE from 'three'
import { getToonGradient } from '@/components/studio3d/scene/toon'
import { Monitor, TextPlane } from '@/components/studio3d/scene/Screen'
import { monitorTexture } from '@/components/studio3d/scene/screens'
import { hotspotById, screenById, type Hotspot } from '@/content/hotspots'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Interactive } from './interactive'

// 家具层：四个房间的设备与办公家具（房间永远可见，家具常驻，双点医院式）。
// 可交互物只有：3 台工位电脑 + 走廊杂志架（点击 = 相机飞往 + 打开对应浮层）。

const G = getToonGradient()

function Box({
  position,
  size,
  color,
  rotation,
}: {
  position: [number, number, number]
  size: [number, number, number]
  color: string
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <boxGeometry args={size} />
      <meshToonMaterial color={color} gradientMap={G} />
    </mesh>
  )
}

// 可点物包装：拖动不算点击（R3F e.delta）；手型光标 + 常亮微光（不再挂头顶箭头）
function Clickable({
  hs,
  onActivate,
  children,
}: {
  hs: Hotspot
  onActivate: (h: Hotspot) => void
  children: React.ReactNode
}) {
  return (
    <Interactive hotspotId={hs.id} onActivate={onActivate}>
      {children}
    </Interactive>
  )
}

// 办公桌工位（桌面 + 双抽屉柜 + 朝走廊的显示器），与 2.5D DeskWorkstation 同布局
function Workstation({
  x,
  z,
  w,
  title,
  items,
  accent,
}: {
  x: number
  z: number
  w: number
  title: string
  items: string[]
  accent: string
}) {
  return (
    <group>
      <Box position={[x - w / 2 + 0.35, 0.38, z]} size={[0.6, 0.72, 0.9]} color="#6da4b8" />
      <Box position={[x + w / 2 - 0.35, 0.38, z]} size={[0.6, 0.72, 0.9]} color="#6da4b8" />
      <Box position={[x, 0.78, z]} size={[w, 0.07, 1.0]} color="#f4f6f8" />
      <Box position={[x, 1.02, z - 0.3]} size={[0.5, 0.06, 0.22]} color="#e8ecf2" />
      <Box position={[x + 0.32, 1.02, z - 0.3]} size={[0.16, 0.04, 0.1]} color="#1f2a44" />
      <Monitor position={[x - 0.05, 1.3, z - 0.3]} size={[1.05, 0.6]} tex={monitorTexture(title, items, accent)} />
    </group>
  )
}

// 机柜 LED 点阵（绿/暗轮闪，贴机柜南立面）
function RackLeds({ x, z }: { x: number; z: number }) {
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    mats.current.forEach((m, i) => {
      if (m) m.color.set((t * 1.6 + i * 0.7) % 3 < 1.7 ? '#2ee06f' : '#1d5c38')
    })
  })
  return (
    <group>
      {[0, 1, 2, 3].map((r) =>
        [0, 1].map((c) => (
          <mesh key={`${r}-${c}`} position={[x + (c - 0.5) * 0.3, 1.7 - r * 0.34, z]}>
            <boxGeometry args={[0.16, 0.1, 0.02]} />
            <meshBasicMaterial
              ref={(m) => {
                mats.current[r * 2 + c] = m
              }}
              color="#2ee06f"
            />
          </mesh>
        )),
      )}
    </group>
  )
}

// 报纸杂志架：照参考图（碳钢黑色落地展架 T-70A）—— 700×360 大底座 + 480 宽窄架体
// + 顶部 LOGO 板 + 四层前倾网孔托板（每层斜靠一本杂志），总高 1.71m。
function MagazineRack({ onActivate }: { onActivate: (h: Hotspot) => void }) {
  const cx = 22.2
  const cz = 11.08
  const W = 0.48 // 架体宽（480mm）
  const D = 0.3 // 架体深（300mm）
  const BASE_W = 0.7
  const BASE_D = 0.36
  const LEAN = 0.26 // 托板前倾角
  const FRAME = '#1d2026' // 碳钢黑
  const TRAY = '#262a31'
  const MESH = '#3b4149' // 网孔面
  const covers = ['#e05656', '#4a8fb8', '#f0b429', '#2dd4a7', '#b06ab3', '#e8ecef']
  const TRAY_Y = [1.24, 0.92, 0.6, 0.28]
  const TITLE_W = W - 0.07
  return (
    <Clickable hs={screenById('magazine')} onActivate={onActivate}>
      {/* 底座（梯形感的厚胎） */}
      <Box position={[cx, 0.035, cz]} size={[BASE_W, 0.07, BASE_D]} color={FRAME} />
      <Box position={[cx, 0.01, cz]} size={[BASE_W - 0.06, 0.03, BASE_D - 0.06]} color="#2b2f36" />
      {/* 背板 + 左右立柱 + 顶部 LOGO 板 */}
      <Box position={[cx, 0.79, cz - D / 2 + 0.02]} size={[TITLE_W, 1.48, 0.02]} color={FRAME} />
      <Box position={[cx - TITLE_W / 2 + 0.0175, 0.79, cz]} size={[0.035, 1.48, 0.06]} color={FRAME} />
      <Box position={[cx + TITLE_W / 2 - 0.0175, 0.79, cz]} size={[0.035, 1.48, 0.06]} color={FRAME} />
      <Box position={[cx, 1.62, cz]} size={[W, 0.17, D - 0.05]} color={FRAME} />
      {/* 四层前倾托板 + 前挡边 + 网孔板 + 斜靠的杂志 */}
      {TRAY_Y.map((y, row) => (
        <group key={`tray-${row}`} position={[cx, y, cz]}>
          <Box position={[0, 0, 0]} size={[TITLE_W, 0.022, D - 0.03]} color={TRAY} rotation={[LEAN, 0, 0]} />
          {/* 前沿挡边（防止杂志滑出） */}
          <Box
            position={[0, 0.055, (D - 0.03) / 2]}
            size={[TITLE_W, 0.06, 0.014]}
            color={FRAME}
            rotation={[LEAN, 0, 0]}
          />
          {/* 托板整面做网孔金属底板（图纸里的冲孔面） */}
          <mesh position={[0, 0.012, 0]} rotation={[LEAN - Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[TITLE_W - 0.02, D - 0.05]} />
            <meshToonMaterial color={MESH} gradientMap={G} />
          </mesh>
          {/* 杂志平躺贴在斜托板上（封面斜朝走廊） */}
          <group position={[0.02, 0.03, 0]} rotation={[LEAN, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.24, 0.022, 0.28]} />
              <meshToonMaterial color={covers[row % covers.length]} gradientMap={G} />
            </mesh>
            <mesh position={[0, 0.015, -0.09]}>
              <boxGeometry args={[0.17, 0.004, 0.045]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, 0.015, 0.0]}>
              <boxGeometry args={[0.13, 0.004, 0.03]} />
              <meshBasicMaterial color="#f8fafc" />
            </mesh>
          </group>
        </group>
      ))}
      {/* 顶部 LOGO 板正面标牌 */}
      <TextPlane position={[cx, 1.62, cz + (D - 0.05) / 2 + 0.006]} size={[0.42, 0.13]} lines={['报刊 · DOCS']} accent="#b45309" />
      {/* 架子前方的地坪提示 */}
      <TextPlane
        position={[cx, 0.03, cz + 0.66]}
        rotation={[-Math.PI / 2, 0, 0]}
        size={[1.5, 0.3]}
        lines={['文档站 · 点击翻阅']}
        accent="#b45309"
      />
    </Clickable>
  )
}

export default function Furniture({ onActivate }: { onActivate: (h: Hotspot) => void }) {
  const ops = hotspotById('monitor-ops')
  const pacs = hotspotById('station-pacs')
  const lis = hotspotById('station-lis')
  return (
    <group>
      {/* ── 机房运维室（x 1–10.2） ── */}
      <Box position={[2.1, 1.1, 4.9]} size={[1.2, 2.2, 1.0]} color="#7c8cf8" />
      <Box position={[3.6, 1.1, 4.9]} size={[1.2, 2.2, 1.0]} color="#7c8cf8" />
      <RackLeds x={2.1} z={5.42} />
      <RackLeds x={3.6} z={5.42} />
      <Clickable hs={ops} onActivate={onActivate}>
        <Workstation
          x={7.75}
          z={6.9}
          w={3.0}
          title="ops-web · 应用管理"
          items={['应用上传 / 版本管理', '运维文档中心', 'SNMP 网络设备监控']}
          accent="#22d3ee"
        />
      </Clickable>

      {/* ── DR 操作间（x 10.6–15.7）：探测器立柱 + 检查床 + 床旁悬吊球管 ── */}
      <Box position={[10.85, 1.3, 6.3]} size={[0.4, 2.6, 1.2]} color="#eef2fa" />
      <Box position={[11.08, 1.3, 6.3]} size={[0.08, 2.2, 0.7]} color="#3f7f96" />
      <Box position={[13.6, 0.5, 6.3]} size={[1.0, 1.0, 0.5]} color="#e8e4da" />
      <Box position={[13.6, 1.08, 6.3]} size={[3.2, 0.3, 1.1]} color="#4f8ea8" />
      <Box position={[12.3, 1.3, 6.3]} size={[0.65, 0.15, 0.9]} color="#f2f4f8" />
      <Box position={[15.25, 1.35, 6.9]} size={[0.5, 2.7, 0.6]} color="#e8e4da" />
      <Box position={[14.2, 2.4, 6.65]} size={[2.3, 0.35, 0.4]} color="#cfd8e8" />
      <Box position={[13.4, 2.05, 6.65]} size={[0.9, 0.45, 0.6]} color="#4a8fb8" />

      {/* ── DR 办公室（x 16.1–21.2）：阅片工位 ── */}
      <Clickable hs={pacs} onActivate={onActivate}>
        <Workstation
          x={17.9}
          z={8.4}
          w={2.8}
          title="PACS · 影像浏览"
          items={['DICOM WorkList 查询', 'C-STORE 接收 / 归档', '申请单联动 · HIS 对接']}
          accent="#60a5fa"
        />
      </Clickable>

      {/* ── 检验科（x 21.6–31）：实验台 + 试管 + 显微镜 + 离心机 ── */}
      <Box position={[25.6, 1.0, 4.8]} size={[4.7, 0.09, 1.0]} color="#ffffff" />
      <Box position={[25.6, 0.5, 4.8]} size={[4.5, 1.0, 0.8]} color="#eef7f2" />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={`tube-${i}`} position={[23.6 + i * 0.22, 1.2, 4.7]}>
          <cylinderGeometry args={[0.07, 0.07, 0.3, 10]} />
          <meshToonMaterial color={i % 2 ? '#ffb3c8' : '#7ee8c3'} gradientMap={G} />
        </mesh>
      ))}
      {/* 显微镜 */}
      <group position={[25.4, 0, 4.8]}>
        <Box position={[0, 1.12, 0]} size={[0.44, 0.06, 0.36]} color="#dfe6f7" />
        <Box position={[0, 1.32, 0]} size={[0.2, 0.34, 0.22]} color="#a8b8dd" />
        <Box position={[0.02, 1.56, 0.02]} size={[0.3, 0.08, 0.18]} color="#8fa3d9" />
        <mesh position={[-0.08, 1.48, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.2, 10]} />
          <meshToonMaterial color="#2f3550" gradientMap={G} />
        </mesh>
      </group>
      {/* 离心机（立式白机身方箱） */}
      <Box position={[27.3, 1.55, 4.8]} size={[0.9, 1.06, 0.85]} color="#eef2fa" />
      <Box position={[27.3, 2.12, 4.8]} size={[0.86, 0.08, 0.8]} color="#d7e2f2" />
      <mesh position={[27.62, 1.85, 5.24]}>
        <cylinderGeometry args={[0.03, 0.03, 0.03, 8]} />
        <meshBasicMaterial color="#0d9f6e" />
      </mesh>
      <mesh position={[27.42, 1.85, 5.24]}>
        <cylinderGeometry args={[0.03, 0.03, 0.03, 8]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      {/* 检验工作站 */}
      <Clickable hs={lis} onActivate={onActivate}>
        <Workstation
          x={26.6}
          z={7.8}
          w={2.8}
          title="LIS · 检验工作站"
          items={['HL7 接入流程', '设备 → 解析入库 → HTTP', 'HIS 同步 / Tauri 客户端']}
          accent="#2dd4a7"
        />
      </Clickable>

      {/* ── 体检中心（x 31.4–39）：候检椅排 + 导检台 + 体检工作站 ── */}
      {/* 候检椅（四把联排，靠北墙） */}
      {[0, 1, 2, 3].map((i) => (
        <group key={`wait-chair-${i}`} position={[32.2 + i * 0.62, 0, 4.1]}>
          <Box position={[0, 0.45, 0]} size={[0.5, 0.08, 0.5]} color="#fbd75b" />
          <Box position={[0, 0.72, -0.24]} size={[0.5, 0.5, 0.07]} color="#f59e0b" />
          {[0.18, -0.18].map((dx) => (
            <mesh key={dx} position={[dx, 0.22, 0.2]}>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
              <meshToonMaterial color="#8a6d4a" gradientMap={G} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 导检台（候检区分隔） */}
      <Box position={[33.6, 0.55, 6.4]} size={[0.35, 1.1, 2.2]} color="#f3e2c2" />
      <Box position={[33.6, 1.14, 6.4]} size={[0.45, 0.08, 2.4]} color="#e8d3a8" />
      {/* 体检工作站 */}
      <Clickable hs={hotspotById('station-checkup')} onActivate={onActivate}>
        <Workstation
          x={36.6}
          z={7.6}
          w={3.0}
          title="体检中心 · 公卫体检"
          items={['HIS 档案/明细中转', '检验报告人工匹配', '体检联查 · 报告打印']}
          accent="#f59e0b"
        />
      </Clickable>

      {/* ── 走廊：杂志架 ── */}
      <MagazineRack onActivate={onActivate} />
    </group>
  )
}

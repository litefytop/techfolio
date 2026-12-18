'use client'

import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getToonGradient } from '@/components/studio3d/scene/toon'
import { TextPlane } from '@/components/studio3d/scene/Screen'
import { type Hotspot } from '@/content/hotspots'
import { Interactive } from './interactive'
import { routePath, type Pt } from './nav'

// 走廊导览员：低多边形抽象人形（基础几何体拼装，无外部模型）。
// 定位：环境叙事 + 相机跟随锚点 + 个人资料入口——填补走廊空旷，点击即时弹 ProfileOverlay。
// 自由寻路：goal（世界米坐标）来自 SandboxApp 的 guideGoal——点地面任意处走该点、点电脑走该热点；
//   人物阻尼走到 goal，相机锁定跟随（FollowCamera）。点地板时无浮层遮挡、走动全程可见。
// 步行姿态：程序化摆动（不用骨架/蒙皮/外部模型）——四肢绕肩/髋关节前后摆 + 身体起伏，
//   幅度随实际移动速度衰减，停下即归位。见 studio-blueprint §1/§2。
// 点击导览员本人：即时弹资料卡，人物不动（见蓝图 §4）。
// 家位 x≈7m / z≈12.8m（走廊西段，进门即见）。

const G = getToonGradient()
// 匀速步速（m/s）：每帧走 速度×dt 的固定步长，时长 = 路径长度 / 速度。
// 不用指数阻尼——damp 越接近目标越慢，表现为"先冲后爬"、远近耗时被压平。
const WALK_SPEED = 3.4

export default function Guide({
  onActivate,
  goal,
  moverRef,
}: {
  onActivate: (h: Hotspot) => void
  goal: [number, number] // 自由寻路目标世界米坐标 [x, z]（点击点/热点位置）；人物阻尼跟随
  moverRef: React.MutableRefObject<THREE.Group | null> // Scene 持有，FollowCamera 读取以实现跟随
}) {
  const moveRef = moverRef
  const headingRef = useRef<THREE.Group>(null) // 朝向层：随移动方向转向（不含地坪文字，避免文字跟着歪）
  // 关节引用：用普通对象收集左右肢体的 group，useFrame 里按速度给它们反向摆动
  const limbs = useRef<Record<string, THREE.Group | null>>({})
  // 固定初始值：只用于首帧渲染，挂载后由 useEffect 落位、useFrame 阻尼接管，不受 goal 后续变化影响
  const initialPos = useRef<[number, number, number]>([goal[0], 0, goal[1]])
  // 门洞路径：goal 变化时从当前位置重规划，逐点行走（不走直线穿墙）
  const pathRef = useRef<Pt[]>([])
  const pathIdx = useRef(0)
  const lastGoal = useRef<Pt>([goal[0], goal[1]])
  const phase = useRef(0)
  const swing = useRef(0) // 0=静止 1=满幅摆动，按实际移动速度平滑过渡
  const skin = '#f0c9a8'
  const shirt = '#6d5ce0'
  const pants = '#33406b'
  const shoe = '#242c46'

  // 初始落位 + 自动化验证引用：只在挂载时设一次初始坐标，之后 position 完全交给 useFrame 阻尼。
  // 关键：group 的 position 不能写成受 goal 控制的 prop，否则 station 变化触发 re-render 时
  // React 会直接把坐标设成新 goal（瞬移），useFrame 的阻尼动画被覆盖——表现为"人物不会走路"。
  useEffect(() => {
    const g = moveRef.current
    if (g) g.position.set(goal[0], 0, goal[1])
    ;(window as unknown as Record<string, unknown>).__guideMover = g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // goal 变化（点地板/电脑）→ 从人物当前位置重新规划门洞路径。
  // 注意：不能在这里 set position（会瞬移），只规划途经点，位置完全交给 useFrame 阻尼。
  useEffect(() => {
    if (goal[0] === lastGoal.current[0] && goal[1] === lastGoal.current[1]) return
    lastGoal.current = [goal[0], goal[1]]
    const g = moveRef.current
    if (!g) return
    pathRef.current = routePath([g.position.x, g.position.z], goal)
    pathIdx.current = 0
  }, [goal])

  useFrame((_, dt) => {
    const g = moveRef.current
    if (!g) return
    const px = g.position.x
    const pz = g.position.z

    // 沿门洞路径匀速逐点走：每帧走固定步长 = 速度×dt，剩余不足一步则精确落点再切下一点。
    // dt 上限 0.05s：切回标签页的大 dt 会让人物瞬移一大截，钳住保证匀速手感。
    const step = WALK_SPEED * Math.min(dt, 0.05)
    const wp = pathRef.current[pathIdx.current]
    if (wp) {
      const dx = wp[0] - px
      const dz = wp[1] - pz
      const d = Math.hypot(dx, dz)
      if (d <= step || d < 1e-4) {
        g.position.x = wp[0]
        g.position.z = wp[1]
        pathIdx.current += 1
        if (pathIdx.current >= pathRef.current.length) pathRef.current = []
      } else {
        g.position.x = px + (dx / d) * step
        g.position.z = pz + (dz / d) * step
      }
    }

    // 本帧实际位移 → 速度（m/s）。匀速段恒为 WALK_SPEED，到达后位移为 0，摆幅自动衰减归位。
    const moved = Math.hypot(g.position.x - px, g.position.z - pz)
    const speed = moved / Math.max(dt, 1e-4)
    const targetSwing = THREE.MathUtils.clamp(speed / WALK_SPEED, 0, 1)
    swing.current = THREE.MathUtils.damp(swing.current, targetSwing, 8, dt)
    const s = swing.current

    // 步频：随速度略增，静止时相位停住（不会原地踏步）
    phase.current += dt * (6 + speed * 0.8)
    const a = Math.sin(phase.current) * s

    // 对侧反相摆动：左腿+右臂同相，右腿+左臂反相（走路自然步态）
    const L = limbs.current
    if (L.legPos) L.legPos.rotation.x = a * 0.5
    if (L.legNeg) L.legNeg.rotation.x = -a * 0.5
    if (L.armPos) L.armPos.rotation.x = -a * 0.42
    if (L.armNeg) L.armNeg.rotation.x = a * 0.42

    // 身体：随步伐轻微上下起伏 + 左右侧倾，幅度都乘 s，静止归零
    const body = limbs.current.body
    if (body) {
      body.position.y = Math.abs(Math.sin(phase.current)) * 0.05 * s
      body.rotation.z = Math.sin(phase.current) * 0.04 * s
    }

    // 朝向：面向移动方向（平滑转向）；速度太低时保持上一朝向，不来回抖。
    // 转的是内层 heading 而非 mover——mover 的位置被相机跟随、光圈是它的子节点；
    // 地坪文字也在 mover 下但不进 heading，所以文字始终贴地正向、不随转身歪掉。
    const heading = headingRef.current
    if (speed > 0.12 && heading) {
      const want = Math.atan2(g.position.x - px, g.position.z - pz)
      const cur = heading.rotation.y
      let diff = want - cur
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      heading.rotation.y = cur + diff * Math.min(1, dt * 6)
    }
  })

  // 用回调 ref 收集关节，避免 render 期间写 ref.current 的 React 警告
  const attach = (key: string) => (node: THREE.Group | null) => {
    limbs.current[key] = node
  }

  return (
    // 外层可动 group：位置 = 人物世界坐标；Interactive 的光圈是其子节点，因此一起平移。
    // lowPriority：人物挡在书架/电脑前时点击让位给可点物，只有单独点中人物才弹资料卡
    <group ref={moveRef} name="guide-mover" position={initialPos.current}>
      <Interactive hotspotId="guide" lowPriority onActivate={onActivate}>
        {/* 朝向层：只包裹人形本体，转身不带着地坪文字歪掉 */}
        <group ref={headingRef}>
        <group ref={attach('body')} scale={1.4}>
          {/* 头：低面数八面体抽象人头 */}
          <mesh position={[0, 1.58, 0]} castShadow>
            <icosahedronGeometry args={[0.17, 0]} />
            <meshToonMaterial color={skin} gradientMap={G} />
          </mesh>
          {/* 躯干：略呈梯形的低面数柱体 */}
          <mesh position={[0, 1.12, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.23, 0.62, 6]} />
            <meshToonMaterial color={shirt} gradientMap={G} />
          </mesh>
          {/* 手臂（两条）：肩关节 y≈1.38，臂身相对肩向下 0.26 */}
          <group name="guide-arm-neg" ref={attach('armNeg')} position={[-0.26, 1.38, 0]}>
            <mesh position={[0, -0.26, 0]} rotation={[0, 0, -0.13]} castShadow>
              <boxGeometry args={[0.1, 0.56, 0.1]} />
              <meshToonMaterial color={skin} gradientMap={G} />
            </mesh>
          </group>
          <group name="guide-arm-pos" ref={attach('armPos')} position={[0.26, 1.38, 0]}>
            <mesh position={[0, -0.26, 0]} rotation={[0, 0, 0.13]} castShadow>
              <boxGeometry args={[0.1, 0.56, 0.1]} />
              <meshToonMaterial color={skin} gradientMap={G} />
            </mesh>
          </group>
          {/* 腿 + 鞋：髋关节 y≈0.73，腿身相对髋向下 0.31，鞋在腿末端 */}
          <group name="guide-leg-neg" ref={attach('legNeg')} position={[-0.1, 0.73, 0]}>
            <mesh position={[0, -0.31, 0]} castShadow>
              <boxGeometry args={[0.13, 0.62, 0.14]} />
              <meshToonMaterial color={pants} gradientMap={G} />
            </mesh>
            <mesh position={[0, -0.67, 0.05]} castShadow>
              <boxGeometry args={[0.15, 0.12, 0.24]} />
              <meshToonMaterial color={shoe} gradientMap={G} />
            </mesh>
          </group>
          <group name="guide-leg-pos" ref={attach('legPos')} position={[0.1, 0.73, 0]}>
            <mesh position={[0, -0.31, 0]} castShadow>
              <boxGeometry args={[0.13, 0.62, 0.14]} />
              <meshToonMaterial color={pants} gradientMap={G} />
            </mesh>
            <mesh position={[0, -0.67, 0.05]} castShadow>
              <boxGeometry args={[0.15, 0.12, 0.24]} />
              <meshToonMaterial color={shoe} gradientMap={G} />
            </mesh>
          </group>
        </group>
        </group>
        {/* 脚边地面提示：留在朝向层外，人物转身时文字始终贴地正向 */}
        <TextPlane
          position={[0, 0.03, 0.52]}
          rotation={[-Math.PI / 2, 0, 0]}
          size={[1.1, 0.24]}
          lines={['点击了解作者']}
          accent="#6d5ce0"
        />
      </Interactive>
    </group>
  )
}

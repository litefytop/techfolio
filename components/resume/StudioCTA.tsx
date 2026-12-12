'use client'

import { useEffect, useState } from 'react'
import { isMobileDevice } from '@/lib/capability'

// 「进入展厅」CTA：唯一入口 = 双点医院式 3D 沙盘（自由视角 + 动态淡墙）。
// 旧的 3D 走廊展厅（/studio3d）已并入这个实现，第二个按钮移除。
// 移动端：不支持（性能 + 交互原因），CTA 整组隐藏，用户只看简历正文。
export default function StudioCTA({ small = false }: { small?: boolean }) {
  const [msg, setMsg] = useState<string | null>(null)
  const [mobile, setMobile] = useState(false)

  useEffect(() => {
    setMobile(isMobileDevice())
  }, [])

  if (mobile) return null

  const go = () => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (nav.connection?.saveData) {
      setMsg('检测到省流量模式，展厅素材已尽量精简；如打不开请回到本页。')
    }
    window.location.href = '/studio/'
  }

  return (
    <span className="cta-wrap">
      <button className={`btn btn-primary ${small ? 'btn-sm' : ''}`} onClick={go}>
        进入 3D 沙盘展厅 →
      </button>
      {msg && <span className="cta-msg">{msg}</span>}
    </span>
  )
}

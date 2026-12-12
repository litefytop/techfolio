'use client'

import dynamicImport from 'next/dynamic'
import type { ComponentType } from 'react'

// 展厅主入口 = 双点医院式 3D 沙盘（自由视角 + 动态淡墙）；3D 走廊展厅为对比候选，独立路由。
const SandboxApp: ComponentType = dynamicImport(() => import('@/components/studio/sandbox/SandboxApp'), {
  ssr: false,
  loading: () => (
    <div className="studio-root">
      <div className="studio-boot">
        <div className="spin" />
        <p>正在进入展厅…</p>
        <p>
          <a href="/studio3d/" style={{ color: '#8b7cff', fontWeight: 600 }}>3D 展厅版 →</a>
          {' · '}
          <a href="/" style={{ color: '#8b7cff', fontWeight: 600 }}>回到标准简历版</a>
        </p>
      </div>
      <noscript>
        <div className="noscript-tip">
          展厅需要启用 JavaScript。完整简历内容都在
          <a href="/" style={{ color: '#8b7cff', fontWeight: 600, margin: '0 6px' }}>标准简历版</a>里，一个不少。
        </div>
      </noscript>
    </div>
  ),
})

export default function StudioPage() {
  return <SandboxApp />
}

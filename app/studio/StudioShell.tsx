'use client'

// 展厅的 client 壳：动态加载 3D 沙盘（关 SSR）。
// 数据注入不在这里——分片高亮 HTML 由 app/studio/page.tsx（RSC，构建期）生成后经 FlowCodeProvider 提供。

import dynamicImport from 'next/dynamic'
import type { ComponentType } from 'react'

const SandboxApp: ComponentType = dynamicImport(() => import('@/components/studio/sandbox/SandboxApp'), {
  ssr: false,
  loading: () => (
    <div className="studio-root">
      <div className="studio-boot">
        <div className="spin" />
        <p>正在进入展厅…</p>
        <p>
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

export default function StudioShell() {
  return <SandboxApp />
}

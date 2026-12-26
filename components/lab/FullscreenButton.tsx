'use client'

import { IconMaximize } from '@tabler/icons-react'

import { buttonVariants } from '@/ui/litefy/skins'

// 让演示区（#lab-demo-root）进入浏览器全屏，不再依赖独立的单文件 HTML。
export default function FullscreenButton() {
  const enterFullscreen = () => {
    const el = document.getElementById('lab-demo-root')
    if (!el) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    void el.requestFullscreen?.().catch(() => {
      /* 浏览器拒绝时保持页面内演示即可 */
    })
  }

  return (
    <button type="button" className={buttonVariants.primary} onClick={enterFullscreen}>
      全屏演示
      <IconMaximize className="size-4" />
    </button>
  )
}
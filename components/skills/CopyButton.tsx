'use client'

import { useEffect, useRef, useState } from 'react'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

// 复制按钮：安装命令与 AI 助手 Prompt 各配一个，点击写入剪贴板并短暂显示「已复制」。

export default function CopyButton({
  text,
  label = '复制',
  className,
}: {
  text: string
  label?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current)
    }
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      if (timer.current != null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* 剪贴板不可用（非安全上下文等）时忽略，命令本身仍可手动选中复制 */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? '已复制' : label}
      className={cn(buttonVariants.outline, 'shrink-0', className)}
    >
      {copied ? <IconCheck className="size-4" /> : <IconCopy className="size-4" />}
      {copied ? '已复制' : label}
    </button>
  )
}
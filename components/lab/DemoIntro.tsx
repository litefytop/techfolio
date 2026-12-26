'use client'

import { IconInfoCircle } from '@tabler/icons-react'
import { Popover, buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

import type { LabIntro } from '@/content/lab'

// 演示页「说明」按钮：点击用 Litefy Popover 弹出一张速览卡片（解决什么问题 / 核心思想 / 复杂度 / 易错点）。
// 点击外部或按 Esc 由 Popover 底层自动关闭；卡片内容来自 content/lab.ts 的 intro 字段。
export default function DemoIntro({ name, intro }: { name: string; intro: LabIntro }) {
  return (
    <Popover
      alignX="start"
      classNames={{
        trigger: cn(buttonVariants.outline),
        content: 'w-[min(26rem,calc(100vw_-_1.5rem))] max-w-none max-h-[min(75vh,34rem)]',
      }}
      trigger={
        <>
          <IconInfoCircle className="size-4" />
          说明
        </>
      }
    >
      <div className="flex flex-col gap-3 p-4 text-left">
        <div className="border-b border-border pb-3">
          <p className="m-0 font-label text-[0.6875rem] tracking-overline text-primary-independent">算法说明</p>
          <p className="mt-1 mb-0 text-sm font-semibold text-foreground">{name}</p>
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-[0.6875rem] tracking-overline text-primary-independent">解决什么问题</span>
          <p className="m-0 text-[0.8125rem] leading-relaxed typo-secondary">{intro.problem}</p>
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-[0.6875rem] tracking-overline text-primary-independent">核心思想</span>
          <p className="m-0 text-[0.8125rem] leading-relaxed typo-secondary">{intro.idea}</p>
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-[0.6875rem] tracking-overline text-primary-independent">复杂度</span>
          <p className="m-0 w-fit rounded-md bg-muted px-2 py-1 text-xs leading-5 text-muted-fg">{intro.complexity}</p>
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-[0.6875rem] tracking-overline text-primary-independent">易错点</span>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {intro.pitfalls.map((p) => (
              <li key={p} className="text-[0.8125rem] leading-relaxed typo-secondary">
                · {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Popover>
  )
}
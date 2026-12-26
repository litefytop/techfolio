import '../site.css'
import '../../components/lab/lab-demo.css'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

// 演示路由样式入口：与主页、笔记共用 app/site.css（Tailwind + Litefy + indigo 品牌覆盖）。
// 各演示的样式按 id 作用域隔离在 components/lab/lab-demo.css（.lab-demo-<id>），
// 演示本体是 React 客户端组件，直接在文档流里渲染，不用 iframe。

export const metadata: Metadata = {
  title: '算法可视化 · CODE CORRIDOR',
  description:
    '把算法一步一步跑给你看：二分查找、快速 / 归并排序、滑动窗口、反转链表、BFS、拓扑排序、Dijkstra、0-1 背包与 KMP / Two-Way 字符串匹配，支持单步、自动播放、拖进度条与自定义输入。',
}

// 演示专用顶栏（server）：与笔记页同款骨架，只放跨路由链接。
function LabHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6 lg:px-8">
        <a href="/" className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-sm border-hair border-border font-label text-[0.6875rem] tracking-overline">
            CC
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-label text-[0.6875rem] tracking-overline sm:text-sm">CODE CORRIDOR</span>
            <span className="mt-1 hidden text-[0.6875rem] typo-secondary sm:block">演示 / LAB</span>
          </span>
        </a>
        <div className="ml-auto flex items-center gap-2">
          <a href="/notes/" className={cn(buttonVariants.text, 'hidden sm:inline-flex')}>
            笔记
          </a>
          <a href="/#knowledge" className={cn(buttonVariants.outline, 'hidden sm:inline-flex')}>
            回知识库
          </a>
          <a href="/studio/" className={cn(buttonVariants.text, 'hidden sm:inline-flex')}>
            3D 沙盘
          </a>
          <a href="/#knowledge" className={cn(buttonVariants.text, 'sm:hidden')}>
            知识库
          </a>
        </div>
      </div>
    </header>
  )
}

export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <LabHeader />
      {children}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs leading-5 typo-secondary md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
          <span>© 2026 CODE CORRIDOR · 算法可视化 · 演示为站内 React 交互组件</span>
          <a href="/#knowledge" className={cn(buttonVariants.text, 'px-2')}>
            回知识库
            <IconArrowUpRight className="size-3.5" />
          </a>
        </div>
      </footer>
    </div>
  )
}
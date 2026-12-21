import '../site.css'
import 'katex/dist/katex.min.css'

import type { Metadata } from 'next'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

// 笔记路由样式入口：与主页共用 app/site.css（Tailwind + Litefy + indigo 品牌覆盖），
// 另加载 KaTeX 公式样式。展厅路由不受影响，维持两套样式隔离的约定。

export const metadata: Metadata = {
  title: '笔记与手册 · CODE CORRIDOR｜DICOM · 点云 · WebGPU · 算法题解',
  description:
    '飞书文档同步的公开笔记：DICOM 网络协议速查、点云开发手册、WebGPU 实战笔记、数据结构与算法题解与开发日志；构建期渲染，Shiki 高亮，KaTeX 公式。',
}

// 笔记专用顶栏（server）：锚点导航在主页，这里只放跨路由链接。
function NotesHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6 lg:px-8">
        <a href="/" className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-sm border-hair border-border font-label text-[0.6875rem] tracking-overline">
            CC
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-label text-[0.6875rem] tracking-overline sm:text-sm">CODE CORRIDOR</span>
            <span className="mt-1 hidden text-[0.6875rem] typo-secondary sm:block">笔记 / NOTES</span>
          </span>
        </a>
        <div className="ml-auto flex items-center gap-2">
          <a href="/#knowledge" className={cn(buttonVariants.text, 'hidden sm:inline-flex')}>
            回知识库
          </a>
          <a href="/studio/" className={cn(buttonVariants.outline, 'hidden sm:inline-flex')}>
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

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <NotesHeader />
      {children}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs leading-5 typo-secondary md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
          <span>© 2026 CODE CORRIDOR · 笔记构建期渲染 · 运行时零请求</span>
          <a href="/#knowledge" className={cn(buttonVariants.text, 'px-2')}>
            回知识库
            <IconArrowUpRight className="size-3.5" />
          </a>
        </div>
      </footer>
    </div>
  )
}

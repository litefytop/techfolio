import '../site.css'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

// 技能路由样式入口：与主页、笔记、演示共用 app/site.css（Tailwind + Litefy + indigo 品牌覆盖）。
// 站点只放技能介绍；完整技能目录住在独立的 Gitee 仓库 agent-skills（.agents/skills/），支持 npx skills 拉取。

export const metadata: Metadata = {
  title: 'AI 协作技能 · CODE CORRIDOR｜Agent Skills 介绍',
  description:
    '把重复的 AI 协作动作沉淀成可复用的 Agent Skills：standardize-agents、write-blueprint、normalize-prompt、write-visualization 四个技能介绍；完整技能在 Gitee 仓库 agent-skills，支持 npx skills 拉取安装。',
}

// 技能专用顶栏（server）：与笔记页同款骨架，只放跨路由链接。
function SkillsHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6 lg:px-8">
        <a href="/" className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-sm border-hair border-border font-label text-[0.6875rem] tracking-overline">
            CC
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-label text-[0.6875rem] tracking-overline sm:text-sm">CODE CORRIDOR</span>
            <span className="mt-1 hidden text-[0.6875rem] typo-secondary sm:block">技能 / SKILLS</span>
          </span>
        </a>
        <div className="ml-auto flex items-center gap-2">
          <a href="/notes/" className={cn(buttonVariants.text, 'hidden sm:inline-flex')}>
            笔记
          </a>
          <a href="/lab/" className={cn(buttonVariants.text, 'hidden sm:inline-flex')}>
            算法可视化
          </a>
          <a href="/#knowledge" className={cn(buttonVariants.outline, 'hidden sm:inline-flex')}>
            回知识库
          </a>
          <a href="/#knowledge" className={cn(buttonVariants.text, 'sm:hidden')}>
            知识库
          </a>
        </div>
      </div>
    </header>
  )
}

export default function SkillsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SkillsHeader />
      {children}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs leading-5 typo-secondary md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
          <span>© 2026 CODE CORRIDOR · 技能介绍 · 完整技能在 Gitee 仓库 agent-skills</span>
          <a href="/#knowledge" className={cn(buttonVariants.text, 'px-2')}>
            回知识库
            <IconArrowUpRight className="size-3.5" />
          </a>
        </div>
      </footer>
    </div>
  )
}
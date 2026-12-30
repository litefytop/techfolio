import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'
import { SITE } from '@/content/site'

// 页脚：公开外链 + 一句隐私说明；联系方式在主页「关于我」板块。

export default function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs leading-5 typo-secondary md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
        <span>
          © 2026 {SITE.wordmark} · {SITE.title} · 公开的技术切片
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a href="#top" className={cn(buttonVariants.text, 'px-2')}>
            回到顶部
          </a>
          <a href="/lab/" className={cn(buttonVariants.text, 'px-2')}>
            算法可视化
          </a>
          <a href="/notes/" className={cn(buttonVariants.text, 'px-2')}>
            笔记
          </a>
          <a href="/skills/" className={cn(buttonVariants.text, 'px-2')}>
            技能
          </a>
                    <a href="/studio/" className={cn(buttonVariants.text, 'px-2')}>
            3D 沙盘
          </a>
          <a href={SITE.links.litefy} target="_blank" rel="noreferrer" className={cn(buttonVariants.text, 'px-2')}>
            litefy.top
            <IconArrowUpRight className="size-3.5" />
          </a>
          <span className="px-2">{SITE.privacy}</span>
        </span>
      </div>
    </footer>
  )
}

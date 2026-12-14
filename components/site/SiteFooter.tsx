import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'
import { SITE } from '@/content/site'

// 页脚：只留公开外链与一句隐私说明，不放邮箱/微信等联系方式。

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

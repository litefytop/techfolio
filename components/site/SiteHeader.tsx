'use client'

import { useEffect, useState } from 'react'
import { IconArrowUpRight, IconMoon, IconSun } from '@tabler/icons-react'
import { Button, buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

// 吸顶导航：品牌标 + 章节锚点 + 明暗切换 + 沙盘入口。
// 沙盘入口用原生 <a>（整页跳转），避免把 /studio 的样式带进主页的 CSS 作用域。

const SECTIONS = [
  { href: '#index', label: '索引' },
  { href: '#build', label: '轨迹' },
  { href: '#stack', label: '工具' },
  { href: '#skills', label: '技能' },
  { href: '#notes', label: '笔记' },
  { href: '#about', label: '关于我' },
]

const STORAGE_KEY = 'cc-theme'

export default function SiteHeader() {
  const [dark, setDark] = useState(false)

  // 主题只在挂载后读，避免服务端渲染与浏览器状态不一致。
  useEffect(() => {
    let stored: string | null = null
    try {
      stored = localStorage.getItem(STORAGE_KEY)
    } catch {
      stored = null
    }
    const next = stored === 'dark'
    document.documentElement.classList.toggle('dark', next)
    setDark(next)
  }, [])

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
    } catch {
      /* 隐私模式下忽略 */
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6 lg:px-8">
        <a href="#top" className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-sm border-hair border-border font-label text-[0.6875rem] tracking-overline">
            CC
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-label text-[0.6875rem] tracking-overline sm:text-sm">CODE CORRIDOR</span>
            <span className="mt-1 hidden text-[0.6875rem] typo-secondary sm:block">技术集 / TECH SHELF</span>
          </span>
        </a>

        <nav className="ml-4 hidden items-center md:flex" aria-label="章节导航">
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} className={cn(buttonVariants.text, 'px-2')}>
              {s.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button
            data-variant="outline"
            aria-label={dark ? '切换到亮色' : '切换到暗色'}
            icon={dark ? <IconSun /> : <IconMoon />}
            onClick={toggleTheme}
          />
          <a href="/studio/" className={cn(buttonVariants.text, 'md:hidden')}>
            沙盘
          </a>
          <a href="/studio/" className={cn(buttonVariants.primary, 'hidden sm:inline-flex')}>
            进入 3D 沙盘
            <IconArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
    </header>
  )
}

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

import { LAB_DEMOS, getLabDemo, labPageHref } from '@/content/lab'
import LabFrame from '@/components/lab/LabFrame'

// 单个演示页（/lab/[id]/）：一个算法一个页面——介绍 + 原理解析入口 + iframe 内嵌演示。
// 静态导出（generateStaticParams + dynamicParams=false）；演示本体仍是 public/lab/<id>.html 单文件，
// 同源 iframe 加载，全屏按钮直接开原文件。

export const dynamicParams = false

export function generateStaticParams() {
  return LAB_DEMOS.map((d) => ({ id: d.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const demo = getLabDemo(id)
  if (!demo) return {}
  return {
    title: `${demo.name} · 算法可视化 · CODE CORRIDOR`,
    description: `${demo.tagline} —— ${demo.kicker}，支持单步、自动播放、拖进度条与自定义输入，零依赖单文件页面。`,
  }
}

export default async function LabDemoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const demo = getLabDemo(id)
  if (!demo) notFound()

  const idx = LAB_DEMOS.findIndex((d) => d.id === demo.id)
  const prev = LAB_DEMOS[idx - 1]
  const next = LAB_DEMOS[idx + 1]

  return (
    <main id="top">
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 md:px-6 lg:px-8 lg:pt-16">
        {/* 返回索引 */}
        <div className="flex flex-wrap items-center gap-2">
          <a href="/lab/" className={buttonVariants.text}>
            ← 全部演示
          </a>
        </div>

        {/* 演示信息：编号 / 分类 / 标题 / 说明 / 要点 / 标签 / 操作 */}
        <div className="mt-6 flex flex-col gap-4">
          <div className="flex items-baseline gap-3">
            <span className="font-label text-xs text-primary-independent">{demo.no}</span>
            <span className="typo-overline typo-secondary">{demo.kicker}</span>
          </div>
          <h1 className="text-h2 m-0 text-pretty">{demo.name}</h1>
          <p className="m-0 max-w-[46em] text-pretty text-base leading-body typo-secondary">{demo.tagline}</p>
          <ul className="m-0 flex flex-col gap-1 p-0 text-sm leading-body typo-secondary">
            {demo.points.map((p) => (
              <li key={p} className="list-none">
                · {p}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {demo.tags.map((t) => (
              <span key={t} className="chip bg-muted text-muted-fg">
                {t}
              </span>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <a className={buttonVariants.outline} href={demo.note.href}>
              看算法文档：{demo.note.label}
              <IconArrowUpRight className="size-4" />
            </a>
            <a className={buttonVariants.primary} href={demo.href} target="_blank" rel="noreferrer">
              全屏打开
              <IconArrowUpRight className="size-4" />
            </a>
          </div>
        </div>

        {/* 内嵌演示：iframe 高度随演示页内容自动撑开 */}
        <div className="mt-8 overflow-hidden rounded-xl border border-border bg-background shadow-sm">
          <LabFrame src={demo.href} title={`${demo.name}（可交互演示）`} />
        </div>
        <p className="mt-3 text-xs leading-5 typo-secondary">
          演示在框内直接操作（← → 单步、空格播放 / 暂停）；区块较小时点「全屏打开」体验更好。
        </p>

        {/* 上一个 / 下一个演示：目前只有一件，等第二件进来自动出现 */}
        {prev || next ? (
          <nav className="mt-12 grid gap-4 border-t border-border pt-6 sm:grid-cols-2" aria-label="其他演示">
            {prev ? (
              <a href={labPageHref(prev.id)} className={cn(buttonVariants.outline, 'justify-between')}>
                <span>← {prev.name}</span>
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={labPageHref(next.id)} className={cn(buttonVariants.outline, 'justify-between')}>
                <span>{next.name} →</span>
              </a>
            ) : null}
          </nav>
        ) : null}

        <div className="mt-10 border-t border-border pt-6">
          <a href="/lab/" className={buttonVariants.outline}>
            返回全部演示
          </a>
        </div>
      </section>
    </main>
  )
}
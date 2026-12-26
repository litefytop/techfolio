import type { ComponentType } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

import { LAB_DEMOS, getLabDemo, labPageHref } from '@/content/lab'
import DemoIntro from '@/components/lab/DemoIntro'
import FullscreenButton from '@/components/lab/FullscreenButton'
import LabKeyboardNav from '@/components/lab/LabKeyboardNav'
import BfsDemo from '@/components/lab/demos/BfsDemo'
import BinarySearchDemo from '@/components/lab/demos/BinarySearchDemo'
import DijkstraDemo from '@/components/lab/demos/DijkstraDemo'
import KmpDemo from '@/components/lab/demos/KmpDemo'
import KnapsackDemo from '@/components/lab/demos/KnapsackDemo'
import MergeSortDemo from '@/components/lab/demos/MergeSortDemo'
import QuickSortDemo from '@/components/lab/demos/QuickSortDemo'
import ReverseLinkedListDemo from '@/components/lab/demos/ReverseLinkedListDemo'
import SlidingWindowDemo from '@/components/lab/demos/SlidingWindowDemo'
import TopologicalSortDemo from '@/components/lab/demos/TopologicalSortDemo'
import TwoWayDemo from '@/components/lab/demos/TwoWayDemo'

// 单个演示页（/lab/[id]/）：一个算法一个页面——介绍 + 原理解析入口 + 演示本体。
// 演示本体全部是本仓库的 React 客户端组件，直接落在正常文档流里：
// 不用 iframe、不限制高度、不裁剪内容；样式按演示 id 作用域隔离在 components/lab/lab-demo.css。
// 「全屏演示」用浏览器 Fullscreen API 让 #lab-demo-root 铺满屏幕。

export const dynamicParams = false

const DEMO_COMPONENTS: Record<string, ComponentType> = {
  'kmp': KmpDemo,
  'two-way': TwoWayDemo,
  'binary-search': BinarySearchDemo,
  'quick-sort': QuickSortDemo,
  'merge-sort': MergeSortDemo,
  'sliding-window': SlidingWindowDemo,
  'reverse-linked-list': ReverseLinkedListDemo,
  'bfs': BfsDemo,
  'topological-sort': TopologicalSortDemo,
  'dijkstra': DijkstraDemo,
  'knapsack': KnapsackDemo,
}

export function generateStaticParams() {
  return LAB_DEMOS.map((d) => ({ id: d.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const demo = getLabDemo(id)
  if (!demo) return {}
  return {
    title: `${demo.name} · 算法可视化 · CODE CORRIDOR`,
    description: `${demo.tagline} —— ${demo.kicker}，支持单步、自动播放、拖进度条与自定义输入。`,
  }
}

export default async function LabDemoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const demo = getLabDemo(id)
  if (!demo) notFound()

  const Demo = DEMO_COMPONENTS[demo.id]
  if (!Demo) notFound()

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
            <DemoIntro name={demo.name} intro={demo.intro} />
            <a className={buttonVariants.outline} href={demo.note.href}>
              看算法文档
              <IconArrowUpRight className="size-4" />
            </a>
            <FullscreenButton />
          </div>
        </div>

        {/* 演示本体：React 组件，直接在文档流里，高度自然撑开 */}
        <div className="mt-8 overflow-hidden rounded-xl border border-border bg-background shadow-sm">
          <Demo />
        </div>
        <p className="mt-3 text-xs leading-5 typo-secondary">
          演示直接嵌入页面（← → 单步、空格播放 / 暂停、Ctrl / ⌘ + ← / → 切换上一个 / 下一个）；想铺满屏幕可点「全屏演示」。
        </p>

        <LabKeyboardNav
          prevHref={prev ? labPageHref(prev.id) : undefined}
          nextHref={next ? labPageHref(next.id) : undefined}
        />

        {/* 上一个 / 下一个演示：按 LAB_DEMOS 顺序自动生成 */}
        {prev || next ? (
          <nav className="mt-12 grid gap-4 border-t border-border pt-6 sm:grid-cols-2" aria-label="其他演示">
            {prev ? (
              <a href={labPageHref(prev.id)} className={cn(buttonVariants.outline, 'justify-self-start')}>
                <span>← {prev.name}</span>
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={labPageHref(next.id)} className={cn(buttonVariants.outline, 'justify-between sm:justify-self-end')}>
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
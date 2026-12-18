import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { getGroupBySlug, getGroupSlug, getNoteGroups } from '@/lib/notes'

// 分组页（/notes/group/[name]）：一组笔记的列表。静态导出（generateStaticParams +
// dynamicParams=false），卡片只列元信息，正文在 /notes/[slug] 构建期渲染。
// 路由用 group/ 子路径而不是 [group] 动态段——与 /notes/[slug] 同层会撞 slug 名。
// 从文章页返回本页时分组状态天然保留（分组本身就是 URL）。

export const dynamicParams = false

export function generateStaticParams() {
  return getNoteGroups().map((g) => ({ name: getGroupSlug(g.key) }))
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params
  const group = getGroupBySlug(name)
  if (!group) return {}
  return {
    title: `${group.key} · 笔记与手册 · CODE CORRIDOR`,
    description: `${group.tagline} —— ${group.notes.length} 篇，CODE CORRIDOR 公开笔记`,
  }
}

export default async function NoteGroupPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  const group = getGroupBySlug(name)
  if (!group) notFound()

  return (
    <main className="mx-auto max-w-6xl px-4 pt-12 pb-20 md:px-6 lg:px-8 lg:pt-16">
      {/* 页头：返回、分组名与篇数 */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <a href="/notes/" className={buttonVariants.text}>
            ← 全部笔记
          </a>
        </div>
        <h1 className="text-h2 m-0 text-pretty">{group.key}</h1>
        <p className="m-0 max-w-[42em] text-base leading-body typo-secondary">
          {group.tagline} · {group.notes.length} 篇
        </p>
      </div>

      {/* 组内笔记卡：章节号 / 日期排序已在数据层完成 */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {group.notes.map((n) => (
          <a key={n.slug} href={`/notes/${n.slug}/`} className="card card-button site-section bg-card p-6 text-card-fg">
            <div className="flex h-full flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <span className="flex flex-wrap gap-2">
                  <span className="chip bg-muted text-muted-fg">{n.section}</span>
                  {n.chapter != null ? <span className="chip bg-muted text-muted-fg">第 {n.chapter} 章</span> : null}
                </span>
                <span className="font-label text-[0.6875rem] typo-secondary shrink-0">
                  {n.date ? n.date.replaceAll('-', '.') : ''}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-h3 m-0">{n.title}</h3>
                {n.description ? (
                  <p className="m-0 line-clamp-3 text-sm leading-body typo-secondary">{n.description}</p>
                ) : null}
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                <span className="font-label text-[0.6875rem] typo-secondary">{n.category}</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                  阅读
                  <IconArrowUpRight className="size-3.5" />
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>

      <div className="mt-14 border-t border-border pt-6">
        <a href="/notes/" className={buttonVariants.outline}>
          返回全部笔记
        </a>
      </div>
    </main>
  )
}

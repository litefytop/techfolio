import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants, Toc } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'
import { getAllNotes, getGroupSlug, getNoteHtml, getNoteMeta, type NoteTocItem } from '@/lib/notes'

// 笔记正文页（/notes/[slug]）：构建期渲染（generateStaticParams + 静态导出），
// Shiki 高亮与 KaTeX 公式都在这一步完成，运行时零请求。
// 导航：litefy 的 Toc 组件（滚动高亮当前章节 + 阅读进度环 + 弹出面板）——
//   xl+ 右侧 sticky 目录栏；xl 以下正文前折叠目录 + 右上角悬浮状态按钮（skin 自带）。
// 目录数据（h2/h3 + 锚点 id）由 lib/notes.ts 渲染管线在构建期提取，运行时零请求。

export const dynamicParams = false

export function generateStaticParams() {
  return getAllNotes().map((n) => ({ slug: n.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const meta = getNoteMeta(slug)
  if (!meta) return {}
  return {
    title: `${meta.title} · 笔记与手册 · CODE CORRIDOR`,
    description: meta.description || `${meta.title} —— CODE CORRIDOR 公开笔记`,
  }
}

function TocList({ items }: { items: NoteTocItem[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {items.map((item) => (
        <li key={item.id} data-depth={item.depth}>
          <a href={`#${item.id}`}>{item.text}</a>
        </li>
      ))}
    </ul>
  )
}

export default async function NotePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const meta = getNoteMeta(slug)
  if (!meta) notFound()

  let html = ''
  let toc: NoteTocItem[] = []
  try {
    const res = await getNoteHtml(meta)
    html = res.html
    toc = res.toc
  } catch {
    html = '<p class="typo-secondary">这篇笔记的正文渲染失败了，稍后再来看看。</p>'
  }

  // litefy Toc 的 items：构建期提取的 h2/h3 直接映射
  const tocItems = toc.map((t) => ({ id: t.id, label: t.text, depth: t.depth }))
  // 主返回路径：分组页（分组本身就是 URL，返回不丢分组状态）
  const groupHref = `/notes/group/${getGroupSlug(meta.group)}/`

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-12 md:px-6 lg:px-8 lg:pt-16">
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-10">
        {/* 正文列：窄屏与文章页一样居中 max-w-3xl；宽屏贴左，右侧留给 Toc */}
        <div className="mx-auto w-full max-w-3xl xl:mx-0">
          {/* 页头：返回、分组、标题与原文链接 */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <a href={groupHref} className={cn(buttonVariants.text, 'px-2')}>
                ← 返回分组
              </a>
              <a href="/notes/" className={cn(buttonVariants.text, 'px-2')}>
                全部笔记
              </a>
              <span className="chip bg-muted text-muted-fg">{meta.group}</span>
              <span className="chip bg-muted text-muted-fg">{meta.section}</span>
            </div>

            <h1 className="text-h2 m-0 text-pretty">{meta.title}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-label text-[0.6875rem] leading-5 typo-secondary">
              {meta.date ? <span>写于 {meta.date.replaceAll('-', '.')}</span> : null}
              {meta.updated && meta.updated !== meta.date ? <span>更新 {meta.updated.replaceAll('-', '.')}</span> : null}
              {meta.chapter != null ? <span>第 {meta.chapter} 章</span> : null}
              {meta.source ? (
                <a
                  href={meta.source}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary-independent"
                >
                  查看原文（飞书）
                  <IconArrowUpRight className="size-3.5" />
                </a>
              ) : null}
            </div>
          </div>

          {/* 窄屏：折叠目录（xl+ 用右侧 Toc 侧栏，这里隐藏） */}
          {toc.length > 0 ? (
            <details className="note-toc-details mt-8 xl:hidden">
              <summary>本文目录 · {toc.length} 节</summary>
              <TocList items={toc} />
            </details>
          ) : null}

          <article className="note-body mt-10" dangerouslySetInnerHTML={{ __html: html }} />

          <div className="mt-14 border-t border-border pt-6">
            <a href={groupHref} className={buttonVariants.outline}>
              返回分组
            </a>
          </div>
        </div>

        {/* xl+：litefy Toc 直接作为 grid item（skin 的 sticky 在 rail 上，nav 被网格拉伸
            出全行高度才有滑动空间；包在 aside 里 sticky 会失效——2026-12-16 用户反馈）；
            窄屏时 nav 高度为 0 不占位，悬浮状态按钮由 skin 自带（fixed 不受影响） */}
        {tocItems.length > 0 ? <Toc items={tocItems} title="本文目录" /> : null}
      </div>
    </main>
  )
}

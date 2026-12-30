import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { buttonVariants, Toc } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'
import { getAllNotes, getGroupSlug, getNoteGroups, getNoteHtml, getNoteMeta, type NoteTocItem } from '@/lib/notes'
import NoteKeyboardNav from '@/components/notes/NoteKeyboardNav'

// 笔记正文页（/notes/[slug]）：构建期渲染（generateStaticParams + 静态导出），
// Shiki 高亮与 KaTeX 公式都在这一步完成，运行时零请求。
// 导航：litefy 的 Toc 组件（滚动高亮当前章节 + 阅读进度环 + 弹出面板）——
//   xl+ 右侧 sticky 目录栏；xl 以下右下角悬浮状态按钮（skin 自带）。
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
  // 同组上一篇 / 下一篇（顺序与分组页列表一致）
  const groupNotes = getNoteGroups().find((g) => g.key === meta.group)?.notes ?? []
  const noteIndex = groupNotes.findIndex((n) => n.slug === meta.slug)
  const prevNote = noteIndex > 0 ? groupNotes[noteIndex - 1] : undefined
  const nextNote = noteIndex >= 0 && noteIndex < groupNotes.length - 1 ? groupNotes[noteIndex + 1] : undefined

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
            </div>
          </div>

          <article className="note-body mt-10" dangerouslySetInnerHTML={{ __html: html }} />

          {/* 同组上一篇 / 下一篇：顺序与分组页列表一致 */}
          {prevNote || nextNote ? (
            <>
              <NoteKeyboardNav
                prevHref={prevNote ? `/notes/${prevNote.slug}/` : undefined}
                nextHref={nextNote ? `/notes/${nextNote.slug}/` : undefined}
              />
              <nav className="mt-14 grid gap-4 border-t border-border pt-6 sm:grid-cols-2" aria-label="同组其他笔记">
                <p className="m-0 font-label text-[0.6875rem] typo-secondary sm:col-span-2">
                  快捷键：Ctrl / ⌘ + ← / → 切换上一篇 / 下一篇
                </p>
                {prevNote ? (
                  <a href={`/notes/${prevNote.slug}/`} className="card card-button bg-card p-4 text-card-fg">
                    <span className="block font-label text-[0.6875rem] typo-secondary">← 上一篇</span>
                    <span className="mt-1 block text-sm font-semibold leading-snug">{prevNote.title}</span>
                  </a>
                ) : (
                  <span />
                )}
                {nextNote ? (
                  <a href={`/notes/${nextNote.slug}/`} className="card card-button bg-card p-4 text-card-fg sm:text-right">
                    <span className="block font-label text-[0.6875rem] typo-secondary">下一篇 →</span>
                    <span className="mt-1 block text-sm font-semibold leading-snug">{nextNote.title}</span>
                  </a>
                ) : null}
              </nav>
            </>
          ) : null}

          <div className={cn('border-t border-border pt-6', prevNote || nextNote ? 'mt-8' : 'mt-14')}>
            <a href={groupHref} className={buttonVariants.outline}>
              返回分组
            </a>
          </div>
        </div>

        {/* xl+：litefy Toc 直接作为 grid item（skin 的 sticky 在 rail 上，nav 被网格拉伸
            出全行高度才有滑动空间；包在 aside 里 sticky 会失效——2026-12-16 用户反馈）；
            窄屏时 nav 高度为 0 不占位，右下角悬浮状态按钮由 skin 自带（fixed 不受影响） */}
        {tocItems.length > 0 ? <Toc items={tocItems} title="本文目录" /> : null}
      </div>
    </main>
  )
}

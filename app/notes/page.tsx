import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'
import Section from '@/components/site/Section'
import { getGroupSlug, getNoteGroups, noteCount } from '@/lib/notes'

// 笔记索引（/notes）：构建期读取 public/blog/*.md 的 frontmatter，按手册分组。
// 本页是分组入口卡（点进 /notes/group/[name] 看组内笔记），卡片只列分组级元信息，
// 正文在 /notes/[slug] 构建期渲染，这里零运行时开销。

export default function NotesPage() {
  const groups = getNoteGroups()
  const total = noteCount()

  return (
    <main id="top">
      {/* 页头：一句主张 + 总量 */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 md:px-6 lg:px-8 lg:pt-24 lg:pb-16">
        <div className="typo-overline flex flex-wrap items-baseline gap-3">
          <span className="text-primary-independent">NOTES</span>
          <span className="typo-secondary">/ 笔记与手册 · {total} 篇</span>
        </div>
        <h1 className="typo-headline mt-5" style={{ letterSpacing: 0, lineHeight: 1.08 }}>
          做过的东西，
          <br />
          都写了下来。
        </h1>
        <p className="mt-6 max-w-[42em] text-pretty text-base leading-body typo-secondary">
          飞书文档同步的公开镜像：五件作品背后的协议速查、渲染管线与算法推导。
          全部在构建期渲染——Shiki 高亮、KaTeX 公式，页面生成之后运行时零请求。
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a className={buttonVariants.primary} href="/#knowledge">
            回到知识库
            <IconArrowUpRight className="size-4" />
          </a>
          <span className="font-label text-[0.6875rem] leading-5 typo-secondary">
            五个分组 · 点进分组看笔记 · 章节按写作顺序排 · 原文链接保留在每篇页头
          </span>
        </div>
      </section>

      {/* 分组入口卡：一开始就按分组组织，返回时分组状态天然保留在 URL 上 */}
      <Section
        id="groups"
        no="01"
        label="COLLECTION"
        title="五个分组"
        lead="按手册 → 算法 → 日志的叙事顺序 · 点卡片进入分组"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((group, gi) => (
            <a
              key={group.key}
              href={`/notes/group/${getGroupSlug(group.key)}/`}
              className="card card-button site-section bg-card p-6 text-card-fg"
            >
              <div className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-label text-[0.6875rem] typo-secondary">
                    {String(gi + 1).padStart(2, '0')}
                  </span>
                  <span className="chip bg-muted text-muted-fg shrink-0">{group.notes.length} 篇</span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3 m-0">{group.key}</h3>
                  <p className="m-0 text-sm leading-body typo-secondary">{group.tagline}</p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="font-label text-[0.6875rem] typo-secondary">
                    {group.notes[group.notes.length - 1]?.date
                      ? `更新至 ${group.notes[group.notes.length - 1].date.replaceAll('-', '.')}`
                      : ''}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                    进入分组
                    <IconArrowUpRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </Section>

      {/* 回到主页 */}
      <div className="mx-auto max-w-6xl px-4 pb-20 md:px-6 lg:px-8">
        <div className="card bg-muted p-6 text-muted-fg md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h3 className="text-h3 m-0 text-foreground">看完了笔记？回走廊看看作品本身</h3>
              <p className="m-0 text-sm leading-body">四间展房与走廊报刊架按真实动线布展，笔记里的协议与管线都能在作品里对上号。</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a className={cn(buttonVariants.outline, 'shrink-0')} href="/lab/">
                去算法可视化看过程
                <IconArrowUpRight className="size-4" />
              </a>
              <a className={cn(buttonVariants.primary, 'shrink-0')} href="/#knowledge">
                回到知识库
                <IconArrowUpRight className="size-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

import type { ReactNode } from 'react'

// 章节骨架：左侧是编号 + 眉标 + 标题（桌面端吸顶），右侧是内容。
// 编号与标题构成“目录页”的阅读节奏，内容区不再重复章节名。

export default function Section({
  id,
  no,
  label,
  title,
  lead,
  children,
}: {
  id: string
  no: string
  label: string
  title: string
  lead?: string
  children: ReactNode
}) {
  return (
    <section id={id} className="site-section border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-[12rem_minmax(0,1fr)] md:px-6 md:py-20 lg:px-8">
        <div className="flex flex-col gap-3 md:sticky md:top-24 md:self-start">
          <div className="flex items-baseline gap-3">
            <span className="font-label text-xs text-primary-independent">{no}</span>
            <span className="typo-overline typo-secondary">{label}</span>
          </div>
          <h2 className="text-h2 m-0">
            <a href={`#${id}`} className="anchor-heading group inline-flex items-baseline gap-2 no-underline">
              {title}
              <span className="font-label text-sm typo-secondary opacity-40 transition-opacity group-hover:opacity-100" aria-hidden="true">
                #
              </span>
              <span className="sr-only">（本节锚点 #{id}）</span>
            </a>
          </h2>
          {lead ? <p className="m-0 text-sm leading-body typo-secondary">{lead}</p> : null}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  )
}

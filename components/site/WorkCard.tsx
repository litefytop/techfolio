import { IconArrowUpRight } from '@tabler/icons-react'
import type { Project } from '@/content/projects'
import { roomOf, studioHref } from '@/content/shelf'

// 作品卡：整卡是一个链接，点哪都进沙盘的对应房间。
// 卡片只读 projects.ts 的文案，房间号与站位读 shelf.ts，不在组件里硬编码。

export default function WorkCard({ project }: { project: Project }) {
  const room = roomOf(project.id)

  return (
    <a
      id={project.anchor}
      href={studioHref(room.station)}
      className="card card-button site-section bg-card p-6 text-card-fg"
    >
      <div className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <span className="font-label text-xs text-primary-independent">{room.no}</span>
          <span className="chip bg-muted text-muted-fg">{room.short}</span>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-h3 m-0">{project.name}</h3>
          <p className="m-0 text-sm leading-body typo-secondary">{project.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {project.tags.slice(0, 3).map((t) => (
            <span key={t} className="chip bg-muted text-muted-fg">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="font-label text-[0.6875rem] typo-secondary">{room.room}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
            在沙盘打开
            <IconArrowUpRight className="size-3.5" />
          </span>
        </div>
      </div>
    </a>
  )
}

import { IconArrowUpRight } from '@tabler/icons-react'
import { SHELF_ROOMS, studioHref } from '@/content/shelf'

// 走廊图：五件作品吊在一条参观动线上（01 走廊报刊架 + 四间展房），点任何一格都直接进沙盘的对应站位。
// 它不是装饰画，而是主页到 3D 沙盘的导航通道——展位编号、展位名与站位一一对应。

export default function CorridorMap() {
  return (
    <div className="hidden select-none lg:block">
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-5 gap-1">
          {SHELF_ROOMS.map((r) => (
            <a
              key={r.station}
              href={studioHref(r.station)}
              className="motion-frame flex min-h-[7.5rem] min-w-0 flex-col justify-between gap-4 rounded-t-md border border-b-0 border-border bg-card p-3 text-card-fg hover:bg-accent hover:text-accent-fg focus-visible:focus-ring"
            >
              <span className="flex items-baseline justify-between font-label text-[0.6875rem]">
                <span>{r.no}</span>
                <IconArrowUpRight className="size-3.5" />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-sm leading-5">{r.short}</span>
                <span className="text-[0.6875rem] leading-4 typo-secondary">{r.note}</span>
              </span>
            </a>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 rounded-b-md border border-border bg-muted px-4 py-3">
          <span className="flex items-center gap-2 font-label text-[0.6875rem] tracking-overline text-muted-fg">
            <span className="size-1.5 rounded-pill bg-primary" aria-hidden />
            CORRIDOR / 走廊
          </span>
          <span className="font-label text-[0.6875rem] text-muted-fg">点展位 → 沙盘站位</span>
        </div>
      </div>
      <p className="mt-3 text-xs leading-5 typo-secondary">
        五件作品沿走廊布展：01 是走廊报刊架（组件库与手记），02–05 是四间展房；入口在西端，体检中心在最东端。
      </p>
    </div>
  )
}

import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'

import { LAB_DEMOS, labPageHref } from '@/content/lab'

// 算法可视化索引（/lab）：一个算法一张卡，点进 /lab/<id>/ 是它自己的展示页（站内 React 组件直接渲染）。
// 演示看过程，原理解析仍留在 /notes——两边互链，文档不搬家。

export default function LabPage() {
  return (
    <main id="top">
      {/* 页头：一句主张 + 与笔记的分工 */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 md:px-6 lg:px-8 lg:pt-24 lg:pb-16">
        <div className="typo-overline flex flex-wrap items-baseline gap-3">
          <span className="text-primary-independent">LAB</span>
          <span className="typo-secondary">/ 算法可视化 · {LAB_DEMOS.length} 件</span>
        </div>
        <h1 className="typo-headline mt-5" style={{ letterSpacing: 0, lineHeight: 1.08 }}>
          把算法，
          <br />
          一步一步跑给你看。
        </h1>
        <p className="mt-6 max-w-[42em] text-pretty text-base leading-body typo-secondary">
          笔记讲原理，演示看过程：可以暂停、单步、拖进度条，也可以换一组输入重新跑。
          一个算法一个页面，每个演示都是站内 React 交互组件，直接在页面里玩，也可以铺满全屏。
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a className={buttonVariants.outline} href="/notes/">
            看原理解析
            <IconArrowUpRight className="size-4" />
          </a>
          <a className={buttonVariants.outline} href="/#knowledge">
            回到知识库
            <IconArrowUpRight className="size-4" />
          </a>
        </div>
      </section>

      {/* 演示卡片：一个算法一张卡，整卡进该演示的独立页面 */}
      <section className="site-section border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {LAB_DEMOS.map((d) => (
              <a key={d.id} href={labPageHref(d.id)} className="card card-button bg-card p-6 text-card-fg">
                <div className="flex h-full flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-label text-xs text-primary-independent">{d.no}</span>
                    <span className="chip bg-muted text-muted-fg shrink-0">{d.kicker}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <h2 className="text-h3 m-0">{d.name}</h2>
                    <p className="m-0 text-sm leading-body typo-secondary">{d.tagline}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {d.tags.map((t) => (
                      <span key={t} className="chip bg-muted text-muted-fg">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="truncate font-label text-[0.6875rem] typo-secondary">
                      附算法文档 · 算法可视化
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                      进入演示
                      <IconArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>
          <p className="mt-6 text-xs leading-5 typo-secondary">
            演示都是站内 React 交互组件：直接在页面里操作，也可以用「全屏演示」铺满屏幕。
          </p>
        </div>
      </section>
    </main>
  )
}
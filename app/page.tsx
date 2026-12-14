import './site.css'

import { IconArrowRight, IconArrowUpRight, IconLock } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

import { projectById } from '@/content/projects'
import { COLOPHONE, SHELF_ROOMS } from '@/content/shelf'
import { SITE } from '@/content/site'

import SiteHeader from '@/components/site/SiteHeader'
import Section from '@/components/site/Section'
import CorridorMap from '@/components/site/CorridorMap'
import WorkCard from '@/components/site/WorkCard'
import BuildTimeline from '@/components/site/BuildTimeline'
import StackList from '@/components/site/StackList'
import SiteFooter from '@/components/site/SiteFooter'

// 技术集主页（/）：公开的技术切片 + 走廊索引 + 3D 沙盘入口。
// 只放可公开的技术画像：没有姓名、联系方式、雇主与年表；完整流程数据仍在 content/ 下，由沙盘消费。

const SHELF_PROJECTS = SHELF_ROOMS.map((r) => projectById(r.projectId))

const SANDBOX_NOTES = ['左键点地面 · 导览员走过去', '点电脑 / 电视 · 打开项目屏幕', '滚轮缩放 · 中键拖动转视角']

export default function ShelfPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />

      <main id="top">
        {/* 首屏：一句主张 + 走廊图。图本身就是导航，不是插画。 */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-14 md:px-6 lg:px-8 lg:pt-24 lg:pb-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
            <div className="min-w-0">
              <div className="typo-overline flex flex-wrap items-baseline gap-3">
                <span className="text-primary">TECH SHELF</span>
                <span className="typo-secondary">/ 个人技术集 · 2026</span>
              </div>

              <h1 className="typo-headline mt-5" style={{ letterSpacing: 0, lineHeight: 1.08 }}>
                一条走廊，
                <br />
                五间房。
              </h1>

              <p className="mt-6 max-w-[42em] text-pretty text-base leading-body typo-secondary">{SITE.intro}</p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a className={buttonVariants.primary} href="/studio/">
                  走进 3D 沙盘
                  <IconArrowRight className="size-4" />
                </a>
                <a className={buttonVariants.outline} href="#index">
                  浏览技术集
                </a>
              </div>

              <div className="mt-6 flex max-w-[38em] items-start gap-2 text-xs leading-5 typo-secondary">
                <IconLock className="mt-1 size-3.5 shrink-0" />
                <span>{SITE.privacy}</span>
              </div>

              <div className="mt-8 flex flex-wrap gap-2">
                {SITE.keywords.map((k) => (
                  <span key={k} className="chip bg-muted text-muted-foreground">
                    {k}
                  </span>
                ))}
              </div>
            </div>

            <CorridorMap />
          </div>
        </section>

        <Section
          id="index"
          no="01"
          label="INDEX"
          title="作品索引"
          lead="五件作品按沙盘里从西到东的顺序排；点任何一张卡，都会直接落到对应房间。"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {SHELF_PROJECTS.map((p) => (
              <WorkCard key={p.id} project={p} />
            ))}

            <a href="/studio/" className="card card-button bg-muted p-6 text-muted-foreground">
              <div className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-label text-xs text-foreground">06</span>
                  <span className="chip bg-background text-foreground">展厅</span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3 m-0 text-foreground">走进沙盘</h3>
                  <p className="m-0 text-sm leading-body">
                    五间房按真实动线摆在一条走廊里。点房间地板或桌上的电脑，镜头会飞过去并播放项目；挡住视线的墙自动淡出。
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['自由视角', 'three.js / R3F', '降级兜底'].map((t) => (
                    <span key={t} className="chip bg-background text-foreground">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="font-label text-[0.6875rem]">桌面端键鼠操作</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary">
                    进入沙盘
                    <IconArrowUpRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </a>
          </div>
        </Section>

        <Section
          id="build"
          no="02"
          label="BUILD LOG"
          title="构建轨迹"
          lead="不写年份和公司，只按系统上线的先后排：地基、平台、影像、检验、体检，最后才把房间摆进走廊。"
        >
          <BuildTimeline />
        </Section>

        <Section
          id="stack"
          no="03"
          label="STACK"
          title="技术栈"
          lead="只列项目里真实用到的东西；没有用过的名词，不写在这一页。"
        >
          <StackList />
        </Section>

        <Section
          id="studio"
          no="04"
          label="STUDIO"
          title="走进走廊"
          lead="沙盘是这套技术集的实体索引：同一批内容，换一种走法。"
        >
          <div className="card bg-muted p-6 text-muted-foreground md:p-8">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <span className="typo-overline text-foreground">3D SANDBOX · /studio</span>
                <h3 className="text-h2 m-0 text-foreground">五间房，一条走廊，可以走进去</h3>
                <p className="m-0 max-w-[46em] text-sm leading-body">
                  导览员会按你的点击走过去；镜头跟着他穿过门洞，墙在挡视线的地方淡出。每个房间的电脑里放着对应项目的轮播，
                  还能展开流程图与脱敏代码。
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {SANDBOX_NOTES.map((n) => (
                  <span key={n} className="chip bg-background text-foreground">
                    {n}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <a className={buttonVariants.primary} href="/studio/">
                  进入 3D 沙盘
                  <IconArrowUpRight className="size-4" />
                </a>
                <span className="font-label text-[0.6875rem] leading-5">
                  移动端不提供展厅动画 · 无 WebGL 时给出降级入口
                </span>
              </div>
            </div>
          </div>
        </Section>

        <Section
          id="about"
          no="05"
          label="COLOPHONE"
          title="关于本站"
          lead="把边界写清楚，比多放几行自我介绍更有用。"
        >
          <div className="grid gap-8 sm:grid-cols-3">
            {COLOPHONE.map((item) => (
              <div key={item.label} className="flex flex-col gap-2">
                <span className="typo-overline">{item.label}</span>
                <p className="m-0 text-sm leading-body typo-secondary">{item.text}</p>
              </div>
            ))}
          </div>

          <div className={cn('mt-10 flex flex-wrap items-center gap-4 border-t border-border pt-6')}>
            <a className={buttonVariants.text} href={SITE.links.litefy} target="_blank" rel="noreferrer">
              Litefy UI 文档站
              <IconArrowUpRight className="size-4" />
            </a>
            <a className={buttonVariants.text} href="/studio/">
              去沙盘看看
              <IconArrowUpRight className="size-4" />
            </a>
            <span className="font-label text-[0.6875rem] typo-secondary">UI / 皮肤：Litefy UI（minimal 方案）</span>
          </div>
        </Section>
      </main>

      <SiteFooter />
    </div>
  )
}


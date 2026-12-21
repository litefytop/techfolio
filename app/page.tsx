import './site.css'

import { IconArrowRight, IconArrowUpRight, IconBrandGithub, IconLock, IconMail } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'
import { cn } from '@/ui/litefy/utils'

import { projectById } from '@/content/projects'
import { ABOUT } from '@/content/about'
import { AGENT_SKILLS } from '@/content/skills'
import { COLOPHONE, SHELF_ROOMS } from '@/content/shelf'
import { SITE } from '@/content/site'
import { getGroupSlug, getNoteGroups, manualGroupCount, noteCount } from '@/lib/notes'

import SiteHeader from '@/components/site/SiteHeader'
import WechatQr from '@/components/site/WechatQr'
import Section from '@/components/site/Section'
import CorridorMap from '@/components/site/CorridorMap'
import WorkCard from '@/components/site/WorkCard'
import BuildTimeline from '@/components/site/BuildTimeline'
import StackList from '@/components/site/StackList'
import SiteFooter from '@/components/site/SiteFooter'

// 技术集主页（/）：作品集 + 笔记入口 + 关于我，单页直出（求职模式：HR 第一屏就是作品）。
// 笔记正文在 /notes 构建期渲染；联系方式公开邮箱 / GitHub / 微信，姓名与雇主仍不上网。

const SHELF_PROJECTS = SHELF_ROOMS.map((r) => projectById(r.projectId))

// 笔记分组卡（构建期读 public/blog 的 frontmatter）与「一点数据」。
// 手册专栏按分组名自动实算（lib/notes 的 manualGroupCount），新增手册类分组自动计入。
const NOTE_GROUPS = getNoteGroups()
const STATS = [
  { value: '5', label: '在展作品' },
  { value: String(noteCount()), label: '公开笔记' },
  { value: String(manualGroupCount()), label: '手册专栏' },
  { value: '80+', label: 'Litefy 组件' },
]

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
                <span className="text-primary-independent">TECH SHELF</span>
                <span className="typo-secondary">/ 个人技术集 · 2026</span>
              </div>

              <h1 className="typo-headline mt-5" style={{ letterSpacing: 0, lineHeight: 1.08 }}>
                一座能走进去的
                <br />
                技术展览。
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
                  <span key={k} className="chip bg-muted text-muted-fg">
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
          lead="五件作品按沙盘里从西到东的顺序排；点任何一张卡，都会直接落到对应的展位。"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {SHELF_PROJECTS.map((p) => (
              <WorkCard key={p.id} project={p} />
            ))}

            <a href="/studio/" className="card card-button bg-muted p-6 text-muted-fg">
              <div className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-label text-xs text-foreground">06</span>
                  <span className="chip bg-background text-foreground">展厅</span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3 m-0 text-foreground">走进沙盘</h3>
                  <p className="m-0 text-sm leading-body">
                    五件作品沿一条走廊布展：四间展房各摆一套系统，走廊报刊架放组件库与手记。点房间地板、工位电脑或报刊架，镜头会飞过去并播放项目；挡住视线的墙自动淡出。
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
                  <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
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
          lead="按真实上线时间排：2022 体检起步、2023 基础设施年、2025 设备到位才有影像与检验，2026 求职季重构再出发；只留技术叙事，不写雇主。"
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
          id="skills"
          no="04"
          label="AGENT SKILLS"
          title="AI 协作技能"
          lead="把重复的 AI 协作动作沉淀成可复用的 Agent Skills：通用规约写在 SKILL.md，项目地址与取值域留在 references 配置里。"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {AGENT_SKILLS.map((s, i) => (
              <article key={s.id} className="card bg-card p-6 text-card-fg">
                <div className="flex h-full flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-label text-xs text-primary-independent">{String(i + 1).padStart(2, '0')}</span>
                    <span className="chip bg-muted text-muted-fg">{s.role}</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-h3 m-0">{s.name}</h3>
                    <p className="m-0 text-sm leading-body typo-secondary">{s.summary}</p>
                  </div>
                  <ul className="m-0 flex flex-col gap-1 p-0 text-xs leading-5 typo-secondary">
                    {s.points.map((p) => (
                      <li key={p} className="list-none">
                        · {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section
          id="notes"
          no="05"
          label="NOTES"
          title="笔记与手册"
          lead="飞书文档同步的公开写作档案：五件作品背后的协议、管线与算法推导，构建期渲染，零运行时请求。"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {NOTE_GROUPS.map((g, i) => (
              <a key={g.key} href={`/notes/group/${getGroupSlug(g.key)}/`} className="card card-button bg-muted p-6 text-muted-fg">
                <div className="flex h-full flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-label text-xs text-foreground">{String(i + 1).padStart(2, '0')}</span>
                    <span className="chip bg-background text-foreground">{g.notes.length} 篇</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-h3 m-0 text-foreground">{g.key}</h3>
                    <p className="m-0 text-sm leading-body">{g.tagline}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="font-label text-[0.6875rem]">公开镜像 · 构建期渲染</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                      查看分组
                      <IconArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </div>
              </a>
            ))}

            <a href="/notes/" className="card card-button bg-card p-6 text-card-fg">
              <div className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-label text-xs text-foreground">06</span>
                  <span className="chip bg-muted text-muted-fg">全部</span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3 m-0">全部笔记</h3>
                  <p className="m-0 text-sm leading-body">
                    共 {noteCount()} 篇：DICOM 速查、点云手册、WebGPU 实战、算法题解与开发日志，章节按写作顺序排。
                  </p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="font-label text-[0.6875rem]">Shiki 高亮 · KaTeX 公式</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                    打开笔记索引
                    <IconArrowUpRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </a>
          </div>
        </Section>

        <Section
          id="about"
          no="06"
          label="ABOUT"
          title="关于我"
          lead="求职模式：联系方式与兴趣摊开写清楚，其余边界照旧。"
        >
          <p className="m-0 max-w-[52em] text-pretty text-sm leading-body">{ABOUT.intro}</p>

          {/* 联系方式：icon 三连（值在 content/site.ts 的 SITE.contact；微信点按弹二维码） */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-card-fg transition-colors hover:bg-muted hover:text-muted-fg"
              href={`mailto:${SITE.contact.email}`}
              aria-label="发邮件"
              title="发邮件"
            >
              <IconMail className="size-5" />
            </a>
            <a
              className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-card-fg transition-colors hover:bg-muted hover:text-muted-fg"
              href={SITE.contact.github}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <IconBrandGithub className="size-5" />
            </a>
            <WechatQr />
          </div>

          {/* 一点数据 */}
          <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col gap-1">
                <span className="text-h2 m-0 text-primary-independent">{s.value}</span>
                <span className="font-label text-[0.6875rem] typo-secondary">{s.label}</span>
              </div>
            ))}
          </div>

          {/* 技术栈与兴趣 */}
          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {ABOUT.interests.map((item) => (
              <div key={item.label} className="flex flex-col gap-2">
                <span className="typo-overline">{item.label}</span>
                <p className="m-0 text-sm leading-body typo-secondary">{item.text}</p>
              </div>
            ))}
          </div>

          {/* 技能清单（保守写实分档） */}
          <div className="mt-10 flex flex-col gap-4 border-t border-border pt-8">
            {ABOUT.skills.map((g) => (
              <div key={g.level} className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-6">
                <span className="typo-overline sm:w-14 shrink-0">{g.level}</span>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((t) => (
                    <span key={t} className="chip bg-muted text-muted-fg">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* 个人特点 */}
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {ABOUT.traits.map((t, i) => (
              <div key={t.title} className="flex flex-col gap-2 border-t border-border pt-4">
                <span className="font-label text-xs text-primary-independent">{String(i + 1).padStart(2, '0')}</span>
                <span className="typo-overline">{t.title}</span>
                <p className="m-0 text-sm leading-body typo-secondary">{t.text}</p>
              </div>
            ))}
          </div>

          {/* 关于本站（站点边界，从旧版 colophon 保留） */}
          <div className="mt-12 border-t border-border pt-8">
            <div className="grid gap-8 sm:grid-cols-3">
              {COLOPHONE.map((item) => (
                <div key={item.label} className="flex flex-col gap-2">
                  <span className="typo-overline">{item.label}</span>
                  <p className="m-0 text-sm leading-body typo-secondary">{item.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a className={buttonVariants.text} href={SITE.links.litefy} target="_blank" rel="noreferrer">
                Litefy UI 文档站
                <IconArrowUpRight className="size-4" />
              </a>
              <a className={buttonVariants.text} href="/notes/">
                笔记索引
                <IconArrowUpRight className="size-4" />
              </a>
              <a className={buttonVariants.text} href="/studio/">
                去沙盘看看
                <IconArrowUpRight className="size-4" />
              </a>
              <span className="font-label text-[0.6875rem] typo-secondary">UI / 皮肤：Litefy UI（minimal 方案）</span>
            </div>
          </div>
        </Section>
      </main>

      <SiteFooter />
    </div>
  )
}


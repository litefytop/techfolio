import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'

import {
  AGENT_SKILLS,
  SKILLS_REPO,
  getAgentSkill,
  skillInstallCmd,
  skillPageHref,
  skillRepoUrl,
} from '@/content/skills'
import { getSkillPreviewFiles, listSkillFiles } from '@/lib/skills'
import CopyButton from '@/components/skills/CopyButton'
import SkillFilePreview from '@/components/skills/SkillFilePreview'

// 单个技能页（/skills/[id]/）：参考 skills 目录站的三段式——
// 概览（技能是什么、何时用、来源仓库与目录信息）→ 安装方式（npx skills / AI 助手 Prompt / 手动安装）→
// 在线预览（文件浏览器 + 只读 SKILL.md 与源码预览，构建期由 content/agent-skills/ 快照渲染）。
// 静态导出（generateStaticParams + dynamicParams=false）；新增技能先在 content/skills.ts 登记，
// 再 npm run sync:skills 把技能仓库快照同步进来。

export const dynamicParams = false

export function generateStaticParams() {
  return AGENT_SKILLS.map((s) => ({ id: s.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const skill = getAgentSkill(id)
  if (!skill) return {}
  return {
    title: `${skill.name} · AI 协作技能 · CODE CORRIDOR`,
    description: `${skill.summary} —— ${skill.role}，完整技能在 Gitee 仓库 agent-skills。`,
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

/** 章节标题：编号式眉标 + 标题，和主导航的阅读节奏一致 */
function SectionHead({ no, label, title, lead }: { no: string; label: string; title: string; lead?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-3">
        <span className="font-label text-xs text-primary-independent">{no}</span>
        <span className="typo-overline typo-secondary">{label}</span>
      </div>
      <h2 className="text-h2 m-0 text-pretty">{title}</h2>
      {lead ? <p className="m-0 max-w-[46em] text-sm leading-body typo-secondary">{lead}</p> : null}
    </div>
  )
}

export default async function SkillDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const skill = getAgentSkill(id)
  if (!skill) notFound()

  const idx = AGENT_SKILLS.findIndex((s) => s.id === skill.id)
  const others = AGENT_SKILLS.filter((s) => s.id !== skill.id)
  const files = listSkillFiles(skill.id)
  const totalSize = files.reduce((sum, f) => sum + f.size, 0)
  const previewFiles = await getSkillPreviewFiles(skill.id)

  const installOne = skillInstallCmd(skill.id)
  const installAll = `npx skills add ${SKILLS_REPO.git} --skill "*" -g`
  const aiPrompt = `请帮我安装 Agent Skill「${skill.name}」：在终端运行 npx skills add ${SKILLS_REPO.git} --skill ${skill.id} -g ，安装完成后读取它的 SKILL.md 并按说明使用。`

  return (
    <main id="top">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-20 md:px-6 lg:px-8 lg:pt-16">
        {/* 面包屑 */}
        <div className="flex flex-wrap items-center gap-2">
          <a href="/skills/" className={buttonVariants.text}>
            ← 全部技能
          </a>
          <span className="font-label text-[0.6875rem] typo-secondary">/</span>
          <span className="font-label text-[0.6875rem] typo-secondary">{skill.name}</span>
        </div>

        {/* 页头：标题 + 一句话定位 + 仓库入口 */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-label text-xs text-primary-independent">SKILL {String(idx + 1).padStart(2, '0')}</span>
            <span className="chip bg-muted text-muted-fg">{skill.role}</span>
            <span className="chip bg-muted text-muted-fg">Agent Skills</span>
          </div>
          <h1 className="text-h2 m-0 break-all text-pretty" style={{ letterSpacing: 0 }}>
            {skill.name}
          </h1>
          <p className="m-0 max-w-[46em] text-pretty text-base leading-body typo-secondary">{skill.summary}</p>
          <div className="flex flex-wrap items-center gap-3">
            <a className={buttonVariants.primary} href={skillRepoUrl(skill.id)} target="_blank" rel="noreferrer">
              打开 Gitee 仓库
              <IconArrowUpRight className="size-4" />
            </a>
            <a className={buttonVariants.outline} href="/#knowledge">
              回到知识库
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-14">
          {/* 01 概览 */}
          <section id="overview" className="flex scroll-mt-24 flex-col gap-6">
            <SectionHead no="01" label="OVERVIEW" title="概览" />
            <div className="card bg-card p-6 text-card-fg md:p-8">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3 m-0">{skill.name} 技能概览</h3>
                  <p className="m-0 text-sm leading-body typo-secondary">{skill.summary}</p>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <span className="typo-overline typo-secondary">什么时候用</span>
                    <ul className="m-0 flex flex-col gap-1.5 p-0 text-sm leading-body typo-secondary">
                      {skill.when.map((w) => (
                        <li key={w} className="list-none">
                          · {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                      <span className="typo-overline typo-secondary">怎么工作</span>
                      <ol className="m-0 flex flex-col gap-2 p-0 text-sm leading-body typo-secondary">
                        {skill.workflow.map((step, i) => (
                          <li key={step} className="flex list-none items-start gap-2.5">
                            <span className="font-label mt-0.5 shrink-0 text-[0.6875rem] text-primary-independent">
                              {String(i + 1).padStart(2, '0')}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    {skill.notFor?.length ? (
                      <div className="border-t border-border pt-4">
                        <span className="typo-overline typo-secondary">不用它</span>
                        <ul className="m-0 mt-2 flex flex-col gap-1 p-0 text-xs leading-5 typo-secondary">
                          {skill.notFor.map((w) => (
                            <li key={w} className="list-none">
                              · {w}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* 来源仓库信息条：仓库 / 目录 / 体积 / 分类 */}
            <div className="card bg-card p-5 text-card-fg">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.7fr)_auto] lg:items-center">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="typo-overline typo-secondary">来源仓库</span>
                  <a href={SKILLS_REPO.url} target="_blank" rel="noreferrer" className="truncate text-sm text-foreground hover:text-primary-independent">
                    gitee.com/a1337650/agent-skills
                  </a>
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="typo-overline typo-secondary">技能目录</span>
                  <code className="truncate font-mono text-xs text-foreground">
                    {SKILLS_REPO.dir}/{skill.id}/
                  </code>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="typo-overline typo-secondary">文件</span>
                  <span className="text-sm text-foreground">
                    {files.length} 个 · {formatSize(totalSize)}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="typo-overline typo-secondary">分类</span>
                  <span className="text-sm text-foreground">{skill.role}</span>
                </div>
                <a className={buttonVariants.outline} href={skillRepoUrl(skill.id)} target="_blank" rel="noreferrer">
                  打开技能目录
                  <IconArrowUpRight className="size-4" />
                </a>
              </div>
            </div>
          </section>

          {/* 02 安装方式 */}
          <section id="install" className="flex scroll-mt-24 flex-col gap-6">
            <SectionHead
              no="02"
              label="INSTALL"
              title="安装方式"
              lead="推荐用 npx skills 一条命令拉取；也可以把 Prompt 交给正在用的 AI 助手代装，或手动克隆仓库。Gitee 仓库要用完整的 .git 地址。"
            />
            <div className="card bg-card p-0 text-card-fg">
              {/* 用 AI 助手安装 */}
              <div className="flex flex-col gap-4 border-b border-border p-6 md:flex-row md:items-start md:justify-between">
                <div className="flex min-w-0 flex-col gap-2">
                  <span className="typo-overline typo-secondary">用 AI 助手安装</span>
                  <p className="m-0 text-sm leading-body typo-secondary">
                    复制这段 Prompt，发给你正在使用的 AI 助手，让它帮你运行安装命令并读一遍 SKILL.md。
                  </p>
                  <pre className="m-0 max-w-[46rem] overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted p-3 font-mono text-xs leading-5 text-foreground">
                    <code>{aiPrompt}</code>
                  </pre>
                </div>
                <CopyButton text={aiPrompt} label="复制 Prompt" className="w-fit" />
              </div>

              {/* 命令行安装 */}
              <div className="flex flex-col gap-4 border-b border-border p-6">
                <div className="flex flex-col gap-2">
                  <span className="typo-overline typo-secondary">命令行安装（只装这个技能）</span>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <pre className="m-0 min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-muted p-4 font-mono text-xs leading-6 text-foreground">
                      <code>{installOne}</code>
                    </pre>
                    <CopyButton text={installOne} label="复制命令" className="w-fit" />
                  </div>
                  <p className="m-0 text-xs leading-5 typo-secondary">
                    去掉 <code className="font-mono">-g</code> 则装进当前项目；安装全部技能用：
                  </p>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <pre className="m-0 min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-6 text-foreground">
                      <code>{installAll}</code>
                    </pre>
                    <CopyButton text={installAll} label="复制" className="w-fit" />
                  </div>
                </div>
              </div>

              {/* 手动安装 */}
              <div className="flex flex-col gap-2 p-6">
                <span className="typo-overline typo-secondary">手动安装</span>
                <p className="m-0 text-sm leading-body typo-secondary">
                  克隆仓库{' '}
                  <code className="font-mono text-xs text-foreground">{SKILLS_REPO.git}</code>，把{' '}
                  <code className="font-mono text-xs text-foreground">
                    {SKILLS_REPO.dir}/{skill.id}/
                  </code>{' '}
                  复制（或软链接）到目标项目的 <code className="font-mono text-xs text-foreground">{SKILLS_REPO.dir}/</code> 下即可。
                </p>
              </div>
            </div>
          </section>

          {/* 03 在线预览 */}
          <section id="preview" className="flex scroll-mt-24 flex-col gap-6">
            <SectionHead
              no="03"
              label="PREVIEW"
              title="在线预览"
              lead="检查来源文件再决定装不装：上面列技能目录里的全部文件，点哪个就在下面只读预览哪个。内容由 Gitee 仓库快照在构建期渲染，不执行任何技能脚本。"
            />
            <SkillFilePreview files={previewFiles} />
          </section>
        </div>

        {/* 其他技能 */}
        <nav className="mt-14 grid gap-4 border-t border-border pt-6 sm:grid-cols-2" aria-label="其他技能">
          {others.map((o) => (
            <a key={o.id} href={skillPageHref(o.id)} className="card card-button bg-card p-5 text-card-fg">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-label text-[0.6875rem] typo-secondary">{o.role}</span>
                  <span className="text-h3 m-0 truncate">{o.name}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                  查看介绍
                  <IconArrowUpRight className="size-3.5" />
                </span>
              </div>
            </a>
          ))}
        </nav>

        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <a href="/skills/" className={buttonVariants.outline}>
            返回全部技能
          </a>
          <a href="/#knowledge" className={buttonVariants.text}>
            回到知识库
            <IconArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
    </main>
  )
}
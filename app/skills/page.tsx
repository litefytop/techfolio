import { IconArrowUpRight } from '@tabler/icons-react'
import { buttonVariants } from '@/ui/litefy/skins'

import { AGENT_SKILLS, SKILLS_INSTALL_CMD, SKILLS_REPO, skillPageHref } from '@/content/skills'
import { listSkillFiles } from '@/lib/skills'

// AI 协作技能索引页（/skills）：紧凑卡片索引，一屏能扫完。
// 点卡片进 /skills/<id>/：概览 → 安装方式 → 在线预览（文件浏览器 + 只读 SKILL.md / 源码），
// 详情页再外链到 Gitee 仓库 gitee.com/a1337650/agent-skills。

export default function SkillsPage() {
  return (
    <main id="top">
      {/* 页头：一句主张 + 获取方式 */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-10 md:px-6 lg:px-8 lg:pt-16 lg:pb-12">
        <div className="typo-overline flex flex-wrap items-baseline gap-3">
          <span className="text-primary-independent">SKILLS</span>
          <span className="typo-secondary">/ AI 协作技能 · {AGENT_SKILLS.length} 个</span>
        </div>
        <h1 className="typo-headline mt-4" style={{ letterSpacing: 0, lineHeight: 1.08 }}>
          把重复的协作动作，
          <br />
          写成可复用的技能。
        </h1>
        <p className="mt-5 max-w-[42em] text-pretty text-base leading-body typo-secondary">
          通用规约写在 SKILL.md，项目地址与取值域留在 references，确定性工作收进 scripts。
          点卡片看概览、安装方式与在线预览；完整技能住在独立的 Gitee 仓库，也能用 npx skills 一条命令拉取。
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a className={buttonVariants.primary} href={SKILLS_REPO.url} target="_blank" rel="noreferrer">
            去 Gitee 仓库
            <IconArrowUpRight className="size-4" />
          </a>
          <a className={buttonVariants.outline} href="/#knowledge">
            回到知识库
          </a>
        </div>
      </section>

      {/* 技能卡片：紧凑三列，整卡进站内详情页 */}
      <section className="site-section border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 lg:px-8">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {AGENT_SKILLS.map((s, i) => (
              <a key={s.id} href={skillPageHref(s.id)} className="card card-button bg-card p-5 text-card-fg">
                <div className="flex h-full flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted font-label text-[0.6875rem] text-primary-independent">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="chip bg-muted text-muted-fg">{s.role}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h2 className="m-0 break-all font-mono text-[0.9375rem] font-semibold leading-6">{s.name}</h2>
                    <p className="m-0 line-clamp-2 text-xs leading-5 typo-secondary">{s.summary}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="font-label text-[0.6875rem] typo-secondary">
                      {listSkillFiles(s.id).length} 个文件
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-label text-[0.6875rem] text-primary-independent">
                      查看介绍
                      <IconArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>

          {/* 统一安装：一句话 + 一条命令；单技能命令、AI 助手 Prompt 与手动安装在详情页 */}
          <div className="card mt-3 bg-muted p-5 text-muted-fg">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold m-0 text-foreground">怎么用</h3>
                <span className="font-label text-[0.6875rem] typo-secondary">
                  单技能命令、AI 助手 Prompt 与手动安装见各技能页的「安装方式」
                </span>
              </div>
              <pre className="m-0 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-6 text-foreground">
                <code>{`# 安装全部技能（全局；去掉 -g 则装进当前项目）
${SKILLS_INSTALL_CMD}

# 先看看仓库里有哪些技能
npx skills add ${SKILLS_REPO.git} --list`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
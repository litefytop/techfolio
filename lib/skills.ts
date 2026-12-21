// 技能在线预览数据层（仅构建期 / server 使用）：读 content/agent-skills/<id>/ 快照，
// .md 文件走 lib/markdown（marked + Shiki）预渲染成 HTML；代码与纯文本只带原文，交给 client 组件
// 原样等宽展示（不把大段源码高亮成 HTML 塞进 RSC 载荷，避免详情页体积膨胀）。
// 快照由 scripts/sync-skills.mjs 从独立技能仓库 ../agent-skills 同步，不要手改 content/agent-skills/。

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

import { renderMarkdown } from './markdown'

export interface SkillFileMeta {
  /** 相对技能目录的路径，统一用 / 分隔 */
  path: string
  /** 字节数 */
  size: number
  /** markdown 为构建期渲染的 HTML；code / text 为原文，由 client 组件等宽展示 */
  kind: 'markdown' | 'code' | 'text'
}

export interface SkillPreviewFile extends SkillFileMeta {
  /** 构建期预渲染好的只读 HTML（仅 markdown） */
  html?: string
  /** 代码与纯文本原文（仅 code / text） */
  text?: string
}

const SNAPSHOT_ROOT = path.join(process.cwd(), 'content', 'agent-skills')
const IGNORE = new Set(['.DS_Store', 'Thumbs.db'])
const CODE_EXT = new Set(['.toml', '.json', '.mjs', '.js', '.ts', '.sh', '.yml', '.yaml', '.css', '.html'])

function skillDir(id: string): string {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`非法技能 id：${id}`)
  return path.join(SNAPSHOT_ROOT, id)
}

function walk(dir: string, rel = ''): SkillFileMeta[] {
  const out: SkillFileMeta[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue
    const abs = path.join(dir, entry.name)
    const nextRel = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      out.push(...walk(abs, nextRel))
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase()
      const kind: SkillFileMeta['kind'] = ext === '.md' ? 'markdown' : CODE_EXT.has(ext) ? 'code' : 'text'
      out.push({ path: nextRel, size: fs.statSync(abs).size, kind })
    }
  }
  return out
}

/** 技能目录里的文件清单：SKILL.md 排第一，其余按路径字典序 */
export function listSkillFiles(id: string): SkillFileMeta[] {
  const dir = skillDir(id)
  if (!fs.existsSync(dir)) return []
  return walk(dir).sort((a, b) => {
    if (a.path === 'SKILL.md') return -1
    if (b.path === 'SKILL.md') return 1
    return a.path.localeCompare(b.path)
  })
}

/** 技能快照总字节数（详情页概览用） */
export function skillSnapshotSize(id: string): number {
  return listSkillFiles(id).reduce((sum, f) => sum + f.size, 0)
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** SKILL.md 的 frontmatter（name / description）做成只读元信息表，排在正文前 */
function frontmatterHtml(data: Record<string, unknown>): string {
  const rows = ['name', 'description']
    .filter((k) => data[k] != null && data[k] !== '')
    .map(
      (k) =>
        `<div class="flex border-b border-border last:border-b-0"><span class="w-24 shrink-0 bg-muted px-3 py-2 font-mono text-muted-fg">${k}</span><span class="min-w-0 flex-1 px-3 py-2 break-words">${escapeHtml(
          String(data[k]),
        )}</span></div>`,
    )
    .join('')
  if (!rows) return ''
  return `<div class="mb-6 overflow-hidden rounded-lg border border-border text-xs leading-6 not-prose">${rows}</div>`
}

/** 构建期把技能目录里的每个文件准备好（供 /skills/[id]/ 在线预览切换） */
export async function getSkillPreviewFiles(id: string): Promise<SkillPreviewFile[]> {
  const dir = skillDir(id)
  if (!fs.existsSync(dir)) return []
  const files = listSkillFiles(id)
  const out: SkillPreviewFile[] = []

  for (const f of files) {
    const raw = fs.readFileSync(path.join(dir, ...f.path.split('/')), 'utf8')
    if (f.kind !== 'markdown') {
      out.push({ ...f, text: raw.replace(/\n$/, '') })
      continue
    }
    let body = raw
    let meta: Record<string, unknown> | null = null
    try {
      const parsed = matter(raw)
      body = parsed.content
      if (Object.keys(parsed.data).length > 0) meta = parsed.data as Record<string, unknown>
    } catch {
      /* frontmatter 解析失败就当普通 markdown */
    }
    const prefix = `skill-${id}-${f.path.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}-`
    const { html: rendered } = await renderMarkdown(body, prefix)
    out.push({ ...f, html: (meta ? frontmatterHtml(meta) : '') + rendered })
  }
  return out
}
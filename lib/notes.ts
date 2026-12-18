// 笔记数据层：构建期读取 public/blog/*.md，frontmatter 解析 + marked 渲染 +
// Shiki 构建期高亮 + KaTeX 公式（$$…$$ 与行内 $…$，代码围栏内不处理）。
// 只能被 server component 在构建期导入（fs / node 依赖），不要从 client component 引用。

import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import katex from 'katex'
import { Marked, type Tokens } from 'marked'
import { codeToHtml } from 'shiki'

export interface NoteMeta {
  slug: string
  /** public/blog 下的源文件名（正文读取用它，与 slug 解耦） */
  file: string
  title: string
  description: string
  date: string
  updated: string
  category: string
  section: string
  /** 「第 X 章」的章节号（手册类分组内排序用），非章节为 null */
  chapter: number | null
  /** 飞书原文链接（用户确认保留公开；个别文档没有则为空串） */
  source: string
  /** 展示分组：由 frontmatter 的 section 归并而来 */
  group: string
}

export interface NoteGroup {
  key: string
  tagline: string
  notes: NoteMeta[]
}

/** 文章内目录项：从 h2/h3 提取（构建期，随正文一起渲染） */
export interface NoteTocItem {
  depth: 2 | 3
  text: string
  id: string
}

const BLOG_DIR = path.join(process.cwd(), 'public', 'blog')

// section → 展示分组。数据结构与算法的三个子 section 归并成一组；
// 没见过的 section 兜底进开发日志。
const GROUP_OF_SECTION: Record<string, string> = {
  'DICOM 网络通信协议速查手册': 'DICOM 速查手册',
  '点云开发手册': '点云开发手册',
  'WebGPU 实战笔记': 'WebGPU 实战笔记',
  '数据结构与算法': '数据结构与算法',
  '简单难度': '数据结构与算法',
  '字符串算法': '数据结构与算法',
  '开发日志': '开发日志',
}

const GROUP_TAGLINES: Record<string, string> = {
  'DICOM 速查手册': 'PACS 作品背后的网络协议：PDU、DIMSE、验证与存储服务',
  '点云开发手册': 'PACS 三维渲染链路：PCD 解析、WASM 提速、Web Worker 到 Three.js',
  'WebGPU 实战笔记': '下一代图形 API：WGSL、渲染管线与矩阵数学推导',
  '数据结构与算法': '题解与推导：双指针之和、链表、栈与矩阵专题',
  '开发日志': '踩坑记录：Tauri 桥接、LIS 服务搭建、静态站点与 SEO',
}

// 分组英文 slug（/notes/group/[name] 路由用）：URL 稳定且 SEO 友好，
// 与 GROUP_TAGLINES 的 key 保持同一集合；未知 key 兑底 dev-log。
export const GROUP_SLUGS: Record<string, string> = {
  'DICOM 速查手册': 'dicom',
  '点云开发手册': 'point-cloud',
  'WebGPU 实战笔记': 'webgpu',
  '数据结构与算法': 'algo',
  '开发日志': 'dev-log',
}

/** 分组 key → 路由 slug */
export function getGroupSlug(key: string): string {
  return GROUP_SLUGS[key] ?? 'dev-log'
}

// marked 实例工厂：gfm（表格 / 任务列表 / 删除线）。
// 注意 marked v18 不再 await 渲染器返回的 Promise（会被字符串化成 "[object Promise]"），
// 所以代码块高亮用占位符方案：渲染器同步回填唯一标记，解析完再统一调 Shiki 替换。
// heading 渲染器：给 h2/h3 生成锚点 id 并收集进目录（h4 不进），供正文页 TOC 导航。
interface CodeJob {
  code: string
  lang: string
}

/** 标题锚点 slug：保留中文/数字、去掉标点、空格转连字符；同名标题加序号去重 */
function headingSlug(text: string, used: Map<string, number>): string {
  const base =
    text
      .trim()
      .toLowerCase()
      .replace(/[*_`~[\]]/g, '')
      .replace(/[^\p{Letter}\p{Number}\s-]+/gu, '')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sec'
  const seen = used.get(base) ?? 0
  used.set(base, seen + 1)
  return seen === 0 ? base : `${base}-${seen}`
}

/** marked 渲染器 this（只用 parseInline） */
interface MarkedRendererThis {
  parser: { parseInline(tokens: unknown[]): string }
}

function createMarked(): { md: Marked; jobs: CodeJob[]; toc: NoteTocItem[] } {
  const jobs: CodeJob[] = []
  const toc: NoteTocItem[] = []
  const usedIds = new Map<string, number>()
  const md = new Marked({ gfm: true, breaks: false })
  md.use({
    renderer: {
      code(token: Tokens.Code): string {
        const code = (token.text ?? '').replace(/\n$/, '')
        const lang = ((token.lang || '').trim().split(/\s+/)[0] || '').toLowerCase()
        jobs.push({ code, lang })
        return `CC-CODE-${jobs.length - 1}-CC`
      },
      heading(this: MarkedRendererThis, token: Tokens.Heading): string {
        if (token.depth !== 2 && token.depth !== 3) {
          return `<h${token.depth}>${this.parser.parseInline(token.tokens)}</h${token.depth}>`
        }
        const id = headingSlug(token.text, usedIds)
        toc.push({ depth: token.depth, text: token.text.replace(/[*_`~]/g, '').trim(), id })
        return `<h${token.depth} id="${id}">${this.parser.parseInline(token.tokens)}</h${token.depth}>`
      },
    },
  })
  return { md, jobs, toc }
}

function plainCode(code: string): string {
  return `<pre class="note-plain"><code>${escapeHtml(code)}</code></pre>`
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 个别文档的 LaTeX 反斜杠（如 \cdot）在 YAML 双引号里不是合法转义，js-yaml 会抛错；
 *  退化成逐行解析简单 key: value 字段。 */
function naiveFrontmatter(raw: string): { data: Record<string, string>; content: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  const data: Record<string, string> = {}
  if (!m) return { data, content: raw }
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w]*):\s*(.*)$/.exec(line)
    if (!kv) continue
    let v = kv[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1)
    }
    data[kv[1]] = v
  }
  return { data, content: raw.slice(m[0].length) }
}

interface ParsedDoc {
  data: Record<string, unknown>
  content: string
}

function parseDoc(file: string): ParsedDoc {
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf-8')
  try {
    const parsed = matter(raw)
    return { data: (parsed.data ?? {}) as Record<string, unknown>, content: parsed.content }
  } catch {
    return naiveFrontmatter(raw)
  }
}

function chapterFromTitle(title: string): number | null {
  const m = /第\s*(\d+|[一二三四五六七八九十]+)\s*章/.exec(title)
  if (!m) return null
  if (/^\d+$/.test(m[1])) return Number(m[1])
  const CN: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
  const s = m[1]
  const i = s.indexOf('十')
  if (i === -1) return CN[s] ?? null
  const tens = i === 0 ? 1 : (CN[s.slice(0, i)] ?? 1)
  const ones = i === s.length - 1 ? 0 : (CN[s.slice(i + 1)] ?? 0)
  return tens * 10 + ones
}

function toDateValue(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return v == null || v === '' ? '' : String(v)
}

function toMeta(file: string): NoteMeta {
  const { data } = parseDoc(file)
  const fallbackTitle = file.replace(/\.md$/, '')
  const title = toDateValue(data.title) || fallbackTitle
  const slug = toDateValue(data.slug) || fallbackTitle
  const category = toDateValue(data.category) || '开发日志'
  const section = toDateValue(data.section) || category
  return {
    slug,
    file,
    title,
    description: toDateValue(data.description),
    date: toDateValue(data.date),
    updated: toDateValue(data.updated),
    category,
    section,
    chapter: chapterFromTitle(title),
    source: toDateValue(data.source),
    group: GROUP_OF_SECTION[section] ?? '开发日志',
  }
}

function compareNotes(a: NoteMeta, b: NoteMeta): number {
  if (a.chapter != null && b.chapter != null && a.chapter !== b.chapter) return a.chapter - b.chapter
  if (a.chapter != null) return -1
  if (b.chapter != null) return 1
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  return a.title.localeCompare(b.title, 'zh')
}

let metasCache: NoteMeta[] | null = null

/** 全部笔记元数据（模块级缓存，构建期多次取不重读盘） */
export function getAllNotes(): NoteMeta[] {
  if (!metasCache) {
    metasCache = fs
      .readdirSync(BLOG_DIR)
      .filter((f) => f.endsWith('.md'))
      .map(toMeta)
      .sort(compareNotes)
  }
  return metasCache
}

/** 笔记总数（主页「关于我」的一点数据直接用） */
export function noteCount(): number {
  return getAllNotes().length
}

export function getNoteMeta(slug: string): NoteMeta | undefined {
  return getAllNotes().find((n) => n.slug === slug)
}

/** 路由 slug → 分组（含组内已排序的笔记）；未知 slug 返回 undefined 由页面 notFound */
export function getGroupBySlug(slug: string): NoteGroup | undefined {
  const key = Object.keys(GROUP_SLUGS).find((k) => GROUP_SLUGS[k] === slug)
  if (!key) return undefined
  return getNoteGroups().find((g) => g.key === key)
}

/** 展示分组：组内已按章节号 / 日期排好，组按手册 → 算法 → 日志的叙事顺序 */
export function getNoteGroups(): NoteGroup[] {
  const all = getAllNotes()
  const keys: string[] = []
  for (const n of all) {
    if (!keys.includes(n.group)) keys.push(n.group)
  }
  const priority = ['DICOM 速查手册', '点云开发手册', 'WebGPU 实战笔记', '数据结构与算法', '开发日志']
  keys.sort((a, b) => {
    const ia = priority.indexOf(a)
    const ib = priority.indexOf(b)
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  })
  return keys.map((key) => ({
    key,
    tagline: GROUP_TAGLINES[key] ?? '开发过程的笔记与记录',
    notes: all.filter((n) => n.group === key),
  }))
}

/** 手册专栏判定：分组名带「手册 / 笔记 / 手记」就算（2026-12-18 用户拍板：自动实算，新增手册类分组自动计入，不再维护写死名单）。 */
export function isManualGroup(key: string): boolean {
  return /手册|笔记|手记/.test(key)
}

/** 手册专栏数：按分组名实算（当前 = DICOM 速查手册 / 点云开发手册 / WebGPU 实战笔记 共 3 个）。 */
export function manualGroupCount(): number {
  return getNoteGroups().filter((g) => isManualGroup(g.key)).length
}

/** KaTeX 公式渲染（构建期、同步）。$$…$$ 为展示式，$…$ 为行内式。 */
function mathHtml(tex: string, display: boolean): string {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false })
  } catch {
    return escapeHtml(display ? `$$${tex}$$` : `$${tex}$`)
  }
}

/** 只处理代码围栏外的公式，避免 shell / 代码示例里的 $ 被误渲染。 */
function renderMathOutsideFences(body: string): string {
  const renderChunk = (chunk: string): string =>
    chunk
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => mathHtml(m, true))
      .replace(/\$([^$\n]+?)\$/g, (whole, m: string) => (/^\s|\s$/.test(m) ? whole : mathHtml(m, false)))

  const out: string[] = []
  let buf: string[] = []
  let inFence = false
  const flush = (): void => {
    out.push(renderChunk(buf.join('\n')))
    buf = []
  }
  for (const line of body.split('\n')) {
    const isFenceMark = /^\s*(```|~~~)/.test(line)
    if (isFenceMark && !inFence) {
      flush()
      inFence = true
      out.push(line)
      continue
    }
    if (isFenceMark && inFence) {
      inFence = false
      out.push(line)
      continue
    }
    if (inFence) {
      out.push(line)
      continue
    }
    buf.push(line)
  }
  flush()
  return out.join('\n')
}

/** 构建期渲染单篇笔记为完整 HTML（Shiki 高亮 + KaTeX 公式）并提取 h2/h3 目录。失败抛错由调用方决定降级。 */
export async function getNoteHtml(meta: NoteMeta): Promise<{ html: string; toc: NoteTocItem[] }> {
  const { content } = parseDoc(meta.file)
  const prepared = renderMathOutsideFences(content)
  const { md, jobs, toc } = createMarked()
  const html = md.parse(prepared) as string
  let out = html
  for (let i = 0; i < jobs.length; i++) {
    const { code, lang } = jobs[i]
    let block: string
    if (!lang) {
      block = plainCode(code)
    } else {
      try {
        block = await codeToHtml(code, { lang, theme: 'github-light' })
      } catch {
        block = plainCode(code)
      }
    }
    out = out.replaceAll(`CC-CODE-${i}-CC`, block)
  }
  return { html: out, toc }
}

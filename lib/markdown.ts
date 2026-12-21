// 共享 Markdown 渲染管线（构建期）：marked（gfm）渲染 + Shiki 代码高亮 + KaTeX 公式，
// 并提取 h2/h3 目录。只被 server component 在构建期导入（fs / node 依赖），
// 不要从 client component 引用。手记（lib/notes.ts）与技能预览（lib/skills.ts）共用。

import katex from 'katex'
import { Marked, type Tokens } from 'marked'
import { codeToHtml } from 'shiki'

/** 文内目录项：从 h2/h3 提取（构建期，随正文一起渲染） */
export interface TocItem {
  depth: 2 | 3
  text: string
  id: string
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

function createMarked(idPrefix: string): { md: Marked; jobs: CodeJob[]; toc: TocItem[] } {
  const jobs: CodeJob[] = []
  const toc: TocItem[] = []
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
        const id = `${idPrefix}${headingSlug(token.text, usedIds)}`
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

/** KaTeX 公式渲染（构建期、同步）。$$…$$ 为展示式，$…$ 为行内式。 */
function mathHtml(tex: string, display: boolean): string {
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: false })
  } catch {
    return escapeHtml(display ? `$$${tex}$$` : `$${tex}$`)
  }
}

/** 只处理代码围栏与行内代码之外的公式，避免 shell / 代码示例里的 $ 被误渲染。 */
function renderMathOutsideFences(body: string): string {
  const renderMath = (text: string): string =>
    text
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => mathHtml(m, true))
      .replace(/\$([^$\n]+?)\$/g, (whole, m: string) => (/^\s|\s$/.test(m) ? whole : mathHtml(m, false)))
  const renderChunk = (chunk: string): string =>
    // 行内代码（`...`）原样保留：技能文档里有 `$API` 这类 shell 变量，不能被当成公式
    chunk
      .split(/(`[^`\n]*`)/g)
      .map((part, i) => (i % 2 === 1 ? part : renderMath(part)))
      .join('')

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

/** 构建期渲染一段 Markdown 为完整 HTML（Shiki 高亮 + KaTeX 公式）并提取 h2/h3 目录。
 *  idPrefix 用于同一页面拼接多份文档时给标题锚点加前缀，避免重名。
 *  失败抛错由调用方决定降级。 */
export async function renderMarkdown(
  body: string,
  idPrefix = '',
): Promise<{ html: string; toc: TocItem[] }> {
  const prepared = renderMathOutsideFences(body)
  const { md, jobs, toc } = createMarked(idPrefix)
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
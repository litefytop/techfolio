'use client'

// 体检总结 / AI 报告的富文本渲染（移植自 hip-client packages/public-health/src/checkup/print/summary-format.tsx）：
// 三种格式自动识别 —— 纯文本按行分段；Markdown 支持标题 / 有序无序列表 / 加粗 / 行内代码；
// HTML 走 DOMParser + 白名单标签转成 React 节点（不把模型输出直接塞进 innerHTML）。

import type { ReactNode } from 'react'

const HTML_TAGS = new Set([
  'P', 'BR', 'HR', 'STRONG', 'B', 'EM', 'I', 'U', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'DIV', 'SPAN', 'SECTION', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH',
])

function detectFormat(raw: string): 'html' | 'markdown' | 'plain' {
  const src = raw.trim()
  if (!src) return 'plain'
  if (/<!doctype html|<html[\s>]/i.test(src)) return 'html'
  if (/<(?:h[1-6]|p|ul|ol|li|strong|b|em|table|section|blockquote|div)\b[^>]*>/i.test(src)) return 'html'
  if (/^#{1,6}\s|\n\s*[-*]\s|\n\s*\d+\.\s|\*\*[^*\n]+\*\*/m.test(src)) return 'markdown'
  return 'plain'
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*([^*\n]+)\*\*|`([^`\n]+)`/g
  let last = 0
  let k = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] !== undefined) out.push(<strong key={`${keyPrefix}-b${k++}`}>{m[1]}</strong>)
    else out.push(<code key={`${keyPrefix}-c${k++}`}>{m[2]}</code>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function plainToNodes(src: string, keyPrefix: string): ReactNode[] {
  return src
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => <p key={`${keyPrefix}-p${i}`}>{line}</p>)
}

function markdownToNodes(src: string, keyPrefix: string): ReactNode[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n')
  const out: ReactNode[] = []
  let i = 0
  let k = 0
  while (i < lines.length) {
    const line = lines[i].trim()
    if (!line) {
      i += 1
      continue
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      const level = Math.min(4, heading[1].length + 1)
      const kids = renderInline(heading[2], `${keyPrefix}-h${k}`)
      const key = `${keyPrefix}-h${k++}`
      if (level === 2) out.push(<h2 key={key}>{kids}</h2>)
      else if (level === 3) out.push(<h3 key={key}>{kids}</h3>)
      else out.push(<h4 key={key}>{kids}</h4>)
      i += 1
      continue
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i += 1
      }
      out.push(
        <ul key={`${keyPrefix}-ul${k++}`}>
          {items.map((it, j) => (
            <li key={j}>{renderInline(it, `${keyPrefix}-li${k}-${j}`)}</li>
          ))}
        </ul>,
      )
      continue
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i += 1
      }
      out.push(
        <ol key={`${keyPrefix}-ol${k++}`}>
          {items.map((it, j) => (
            <li key={j}>{renderInline(it, `${keyPrefix}-oli${k}-${j}`)}</li>
          ))}
        </ol>,
      )
      continue
    }
    // 普通段落：连续非空行合并成一段
    const para: string[] = [line]
    i += 1
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|[-*]\s+|\d+\.\s+)/.test(lines[i].trim())) {
      para.push(lines[i].trim())
      i += 1
    }
    out.push(<p key={`${keyPrefix}-p${k++}`}>{renderInline(para.join(''), `${keyPrefix}-pi${k}`)}</p>)
  }
  return out
}

function htmlToNodes(html: string, keyPrefix: string): ReactNode[] {
  if (typeof DOMParser === 'undefined') return plainToNodes(html.replace(/<[^>]+>/g, ''), keyPrefix)
  let doc: Document
  try {
    doc = new DOMParser().parseFromString(html, 'text/html')
  } catch {
    return plainToNodes(html, keyPrefix)
  }
  let k = 0
  const walk = (nodes: ArrayLike<Node>): ReactNode[] => {
    const res: ReactNode[] = []
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i]
      if (n.nodeType === 3) {
        const t = n.textContent ?? ''
        if (t.trim()) res.push(t)
        continue
      }
      if (n.nodeType !== 1) continue
      const el = n as HTMLElement
      const tag = el.tagName.toUpperCase()
      if (!HTML_TAGS.has(tag)) {
        res.push(...walk(el.childNodes))
        continue
      }
      const key = `${keyPrefix}-n${k++}`
      const kids = walk(el.childNodes)
      switch (tag) {
        case 'BR':
          res.push(<br key={key} />)
          break
        case 'HR':
          res.push(<hr key={key} />)
          break
        case 'STRONG':
        case 'B':
          res.push(<strong key={key}>{kids}</strong>)
          break
        case 'EM':
        case 'I':
          res.push(<em key={key}>{kids}</em>)
          break
        case 'U':
          res.push(<u key={key}>{kids}</u>)
          break
        case 'H1':
          res.push(<h1 key={key}>{kids}</h1>)
          break
        case 'H2':
          res.push(<h2 key={key}>{kids}</h2>)
          break
        case 'H3':
          res.push(<h3 key={key}>{kids}</h3>)
          break
        case 'H4':
          res.push(<h4 key={key}>{kids}</h4>)
          break
        case 'H5':
          res.push(<h5 key={key}>{kids}</h5>)
          break
        case 'H6':
          res.push(<h6 key={key}>{kids}</h6>)
          break
        case 'UL':
          res.push(<ul key={key}>{kids}</ul>)
          break
        case 'OL':
          res.push(<ol key={key}>{kids}</ol>)
          break
        case 'LI':
          res.push(<li key={key}>{kids}</li>)
          break
        case 'BLOCKQUOTE':
          res.push(<blockquote key={key}>{kids}</blockquote>)
          break
        case 'TABLE':
          res.push(<table key={key}>{kids}</table>)
          break
        case 'THEAD':
          res.push(<thead key={key}>{kids}</thead>)
          break
        case 'TBODY':
          res.push(<tbody key={key}>{kids}</tbody>)
          break
        case 'TR':
          res.push(<tr key={key}>{kids}</tr>)
          break
        case 'TD':
          res.push(<td key={key}>{kids}</td>)
          break
        case 'TH':
          res.push(<th key={key}>{kids}</th>)
          break
        case 'P':
          res.push(<p key={key}>{kids}</p>)
          break
        default:
          res.push(<div key={key}>{kids}</div>)
      }
    }
    return res
  }
  return walk(doc.body.childNodes)
}

export function SummaryRichText({ text, className }: { text: string; className?: string }) {
  const src = text.trim()
  if (!src) return null
  const format = detectFormat(src)
  let nodes: ReactNode[]
  if (format === 'html') nodes = htmlToNodes(src, 'rt')
  else if (format === 'markdown') nodes = markdownToNodes(src, 'rt')
  else nodes = plainToNodes(src, 'rt')
  return <div className={`chk-rt${className ? ` ${className}` : ''}`}>{nodes}</div>
}
'use client'

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import {
  DemoRoot,
  LabExplain,
  LabHero,
  LabPlayback,
  PresetButtons,
  useFitCell,
  useLabPlayer,
  type StepInfo,
} from '../demo-ui'

interface Frame {
  action: string
  nxt: number[]
  prev: number
  curr: number
  next: number | null
  justReversed: number
  reversedCount: number
  head?: number
}

const PRESETS = [
  { label: '经典 1→5', vals: '1, 2, 3, 4, 5' },
  { label: '两节点', vals: '1, 2' },
  { label: '单节点', vals: '7' },
  { label: '含重复', vals: '3, 1, 3, 2' },
  { label: '较长链表', vals: '10, 20, 30, 40, 50, 60' },
]
const MAX_N = 8

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const nodeName = (idx: number) => (idx === -1 ? 'null' : `节点 ${idx}`)

function buildTrace(values: number[]) {
  const n = values.length
  const nxt = values.map((_, i) => (i + 1 < n ? i + 1 : -1))
  const frames: Frame[] = []
  let prev = -1
  let curr = n > 0 ? 0 : -1
  const countReversed = () => {
    let c = 0
    for (let i = 0; i < n; i++) if (nxt[i] < i) c++
    return c
  }
  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({ action, nxt: nxt.slice(), prev, curr, next: null, justReversed: -1, reversedCount: 0, ...extra })
  }
  snap('init', { next: null })
  while (curr !== -1) {
    const nextNode = nxt[curr]
    snap('save-next', { prev, curr, next: nextNode, reversedCount: countReversed() })
    nxt[curr] = prev
    snap('reverse', { prev, curr, next: nextNode, justReversed: curr, reversedCount: countReversed() })
    prev = curr
    curr = nextNode
    snap('advance', { prev, curr, next: nextNode, justReversed: -1, reversedCount: countReversed() })
  }
  snap('done', { prev, curr: -1, next: null, reversedCount: countReversed(), head: prev })
  return { frames, head: prev, nxt: nxt.slice() }
}

function describe(f: Frame, vals: number[]): StepInfo {
  const curVal = f.curr !== -1 ? vals[f.curr] : null
  switch (f.action) {
    case 'init':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: `初始化：prev = null，curr = 头节点 ${vals[0] != null ? `（${vals[0]}）` : ''}`,
        desc: `所有箭头目前都向右指。令 ${k('prev = null')}（已反转部分的头）、${k('curr = 节点 0')}（待处理的第一个节点），准备逐个把指针掉头。`,
        formula: `${k('prev = null')} &nbsp; ${k('curr = 节点 0')}`,
      }
    case 'save-next':
      return {
        kind: '保存后继',
        kindCls: 'warn',
        title: `curr 是节点 ${f.curr}（${curVal}）：先保存 next = ${nodeName(f.next!)}`,
        desc: `马上要把 ${k('curr.next')} 改掉，改完就找不到后面的节点了。所以先令 ${k('next = curr.next')} = ${tok(nodeName(f.next!), 'j')}，把它暂存起来。`,
        formula: `${k('next = curr.next')} = ${k(nodeName(f.next!))}`,
      }
    case 'reverse':
      return {
        kind: '反转指针',
        kindCls: 'ok-strong',
        title: `把节点 ${f.curr} 的 next 指向 ${nodeName(f.prev)}`,
        desc: `执行 ${k('curr.next = prev')}：节点 ${f.curr}（${tok(curVal, 'match')}）的指针掉头指向 ${f.prev === -1 ? tok('null', 'bad') : tok(`节点 ${f.prev}`, 'i')}。从这一刻起，它正式加入已反转的那一段（左侧绿色箭头）。`,
        formula: `${k('curr.next = prev')} &nbsp;→&nbsp; 节点 ${f.curr}.next = ${f.prev === -1 ? 'null' : f.prev}`,
      }
    case 'advance':
      return {
        kind: '整体右移',
        kindCls: 'warn',
        title: 'prev 和 curr 各向右走一步',
        desc: `令 ${k('prev = curr')} = ${nodeName(f.prev)}，再令 ${k('curr = next')} = ${f.curr === -1 ? 'null，循环结束' : `${nodeName(f.curr)}（${vals[f.curr]}）`}。之前保存的 next 就是这里要前进到的位置。`,
        formula: `${k(`prev = ${f.prev === -1 ? 'null' : `节点 ${f.prev}`}`)} &nbsp; ${k(`curr = ${f.curr === -1 ? 'null' : `节点 ${f.curr}`}`)}`,
      }
    default: {
      const order: number[] = []
      let p = f.head!
      while (p !== -1) {
        order.push(vals[p])
        p = f.nxt[p]
      }
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: `反转完成！新头节点是节点 ${f.head}（${vals[f.head!]}）`,
        desc: `curr 走到 null，循环结束。此时 prev 指向原链表的尾节点——也就是新链表的头。沿 next 指针读出新链表：${k(`${order.join(' → ')} → null`)}。整条链表只遍历一次，时间 ${k('O(n)')}，只用了三个指针，空间 ${k('O(1)')}。`,
        formula: `${k(`${order.join(' → ')} → null`)} &nbsp; ${k(`返回节点 ${f.head}`)}`,
      }
    }
  }
}

interface LinkPath {
  d: string
  cls: string
  marker: string
}

export default function ReverseLinkedListDemo() {
  const [input, setInput] = useState(PRESETS[0].vals)
  const [vals, setVals] = useState(PRESETS[0].vals.split(', ').map(Number))
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(vals), [vals])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const n = vals.length
  const { ref: wrapRef, cell: nodeW } = useFitCell(Math.max(1, n), {
    min: 54,
    max: 84,
    gap: 30,
    padding: 36,
    reserve: 88,
  })
  const gap = 30

  const nodesRef = useRef<HTMLDivElement>(null)
  const [paths, setPaths] = useState<LinkPath[]>([])

  useLayoutEffect(() => {
    const wrap = nodesRef.current
    if (!wrap) return
    const wrapRect = wrap.getBoundingClientRect()
    const nextPaths: LinkPath[] = []
    for (let idx = 0; idx < n; idx++) {
      const j = f.nxt[idx]
      if (j === -1) continue
      const fromEl = wrap.querySelector<HTMLElement>(`[data-idx="${idx}"]`)
      const toEl = wrap.querySelector<HTMLElement>(`[data-idx="${j}"]`)
      if (!fromEl || !toEl) continue
      const a = fromEl.getBoundingClientRect()
      const b = toEl.getBoundingClientRect()
      const forward = j > idx
      const x1 = a.left + a.width / 2 - wrapRect.left
      const x2 = b.left + b.width / 2 - wrapRect.left
      const g = Math.abs(x2 - x1)
      let d: string
      let cls: string
      let marker: string
      if (forward) {
        const y1 = a.top - wrapRect.top + 1
        const y2 = b.top - wrapRect.top + 1
        const lift = Math.min(34, 16 + g * 0.06)
        d = `M ${x1} ${y1} C ${x1} ${y1 - lift}, ${x2} ${y2 - lift}, ${x2} ${y2 - 3}`
        cls = 'link'
        marker = 'url(#ah-fwd)'
      } else {
        const y1 = a.bottom - wrapRect.top - 1
        const y2 = b.bottom - wrapRect.top - 1
        const drop = 22 + Math.min(20, g * 0.05)
        d = `M ${x1} ${y1} C ${x1} ${y1 + drop}, ${x2} ${y2 + drop}, ${x2} ${y2 + 3}`
        const isCur = f.action === 'reverse' && idx === f.justReversed
        cls = `link rev${isCur ? ' curr-rev' : ''}`
        marker = isCur ? 'url(#ah-cur)' : 'url(#ah-rev)'
      }
      nextPaths.push({ d, cls, marker })
    }
    setPaths(nextPaths)
  }, [f, n, nodeW, gap])

  const apply = (text = input) => {
    const parts = text.trim().split(/[\s,，→>-]+/).filter((x) => x.length)
    const errs: string[] = []
    if (!parts.length) errs.push('链表不能为空')
    if (parts.length > MAX_N) errs.push(`最多 ${MAX_N} 个节点（当前 ${parts.length} 个）`)
    let nums: number[] = []
    if (parts.length) {
      const parsed = parts.map(Number)
      if (parsed.some((x) => !Number.isFinite(x))) errs.push('节点值只能填数字（用逗号或空格分隔）')
      else nums = parsed.map((x) => Math.round(x * 100) / 100)
      if (nums.some((x) => Math.abs(x) > 999)) errs.push('节点值请控制在 −999 ~ 999 之间')
    }
    if (errs.length) {
      setError(`${errs.join('；')}。`)
      return
    }
    setError('')
    setVals(nums)
    setRunId((x) => x + 1)
  }

  const info = describe(f, vals)
  const tags: { idx: number; cls: string; text: string }[] = []
  if (f.prev >= 0) tags.push({ idx: f.prev, cls: 'prev', text: 'prev' })
  if (f.curr >= 0) tags.push({ idx: f.curr, cls: 'curr', text: 'curr' })
  if (f.next != null && f.next >= 0 && f.action !== 'done') tags.push({ idx: f.next, cls: 'next', text: 'next' })
  const byIdx: Record<number, typeof tags> = {}
  let maxLane = 1
  for (const t of tags) {
    ;(byIdx[t.idx] ||= []).push(t)
    maxLane = Math.max(maxLane, byIdx[t.idx].length)
  }
  const ptrH = 34 + (maxLane - 1) * 25

  const stats: { text: string; value: string; cls?: string }[] = [
    { text: 'prev', value: f.prev === -1 ? 'null' : `节点 ${f.prev}（${vals[f.prev]}）`, cls: 'is-brand' },
    { text: 'curr', value: f.curr === -1 ? 'null' : `节点 ${f.curr}（${vals[f.curr]}）`, cls: 'is-amber' },
    { text: 'next', value: f.next == null ? '—' : f.next === -1 ? 'null' : `节点 ${f.next}（${vals[f.next]}）`, cls: 'is-teal' },
    { text: '已反转', value: `${f.reversedCount} / ${vals.length}` },
  ]
  if (f.action === 'done') stats.push({ text: '新头节点', value: `节点 ${f.prev}（${vals[f.prev]}）`, cls: 'is-brand' })

  return (
    <DemoRoot id="reverse-linked-list">
      <LabHero
        badge="链表 · 算法可视化"
        title="反转链表可视化"
        sub={
          <>
            三个指针 <b>prev / curr / next</b> 一路向右：先用 <code>next</code> 记住下一个节点，再把 <code>curr.next</code> 指回{' '}
            <code>prev</code>，最后整体右移一格。
          </>
        }
        pills={['三指针迭代', '原地反转 · 不改节点值', '时间 O(n)', '空间 O(1)']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="valsInput">链表节点值（从头到尾，逗号或空格分隔，最多 8 个）</label>
          <input
            id="valsInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 1, 2, 3, 4, 5"
            value={input}
            onChange={(e) => setInput(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                apply()
              }
            }}
          />
        </div>
        <button
          id="applyBtn"
          className="btn btn-primary"
          type="button"
          onClick={(e) => {
            apply()
            e.currentTarget.blur()
          }}
        >
          生成演示
        </button>
        <div className="presets" id="presets">
          <PresetButtons
            presets={PRESETS.map((p) => ({ label: p.label, title: p.vals }))}
            active={(idx) => PRESETS[idx].vals === input.trim()}
            onPick={(idx) => {
              setInput(PRESETS[idx].vals)
              apply(PRESETS[idx].vals)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="stage-wrap" id="stageWrap" ref={wrapRef}>
          <div className="stage" id="stage" style={{ '--node-w': `${nodeW}px`, '--gap': `${gap}px` } as CSSProperties}>
            <div className="row ptr-row" id="rowPtr">
              <div className="row-label" />
              <div className="row-body" id="rowPtrBody" style={{ height: ptrH }}>
                {vals.map((_, idx) => (
                  <div key={idx} className="ptr-cell" style={{ height: ptrH, width: nodeW }}>
                    {(byIdx[idx] || []).map((t, lane) => (
                      <span key={t.text} className={`ptr ptr-${t.cls}`} style={{ bottom: 2 + lane * 25 }}>
                        {t.text}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="row nodes-row" id="rowNodes">
              <div className="row-label">
                <span className="lab-main">链表</span>
                <span className="lab-sub">next 指针见图</span>
              </div>
              <div className="row-body" id="rowNodesBody" ref={nodesRef}>
                {vals.map((val, idx) => {
                  const cls = ['node']
                  if (f.action === 'done') cls.push('is-done')
                  if (idx === f.prev && f.action !== 'done') cls.push('is-prev')
                  if (idx === f.curr && f.action !== 'done') cls.push('is-curr')
                  if (idx === f.next && f.action !== 'done' && f.next !== f.curr) cls.push('is-curr')
                  if (f.action === 'done' && idx === f.prev) cls.push('is-head')
                  if (f.nxt[idx] < idx) cls.push('is-reversed')
                  return (
                    <div key={idx} className={cls.join(' ')} data-idx={idx}>
                      <span className="idx">{idx}</span>
                      <span className="val">{val}</span>
                      <span className="nx">next: {f.nxt[idx] === -1 ? '∅' : f.nxt[idx]}</span>
                    </div>
                  )
                })}
                <svg id="linkOverlay" className="overlay" aria-hidden="true">
                  <defs>
                    <marker id="ah-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
                    </marker>
                    <marker id="ah-rev" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#16a34a" />
                    </marker>
                    <marker id="ah-cur" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#d97706" />
                    </marker>
                  </defs>
                  {paths.map((p, i) => (
                    <path key={i} d={p.d} className={p.cls} markerEnd={p.marker} />
                  ))}
                </svg>
              </div>
            </div>
          </div>
        </div>
        <div className="stats" id="stats">
          {stats.map((it) => (
            <span key={it.text} className={`stat${it.cls ? ` ${it.cls}` : ''}`}>
              <span>{it.text}</span>
              <b>{it.value}</b>
            </span>
          ))}
        </div>
        <div className="legend">
          <span className="lg">
            <i className="sw sw-fwd" />原方向 next（向右）
          </span>
          <span className="lg">
            <i className="sw sw-rev" />已反转 next（向左）
          </span>
          <span className="lg">
            <i className="sw sw-prev" />prev 指针
          </span>
          <span className="lg">
            <i className="sw sw-curr" />curr 指针
          </span>
          <span className="lg">
            <i className="sw sw-head" />反转后的新头节点
          </span>
        </div>
      </section>

      <LabExplain step={player.step} total={trace.frames.length} info={info} />
      <LabPlayback
        step={player.step}
        total={trace.frames.length}
        playing={player.playing}
        speed={player.speed}
        atEnd={player.atEnd}
        onGoto={player.goto}
        onStepBy={player.stepBy}
        onJump={player.jumpTo}
        onToggle={player.togglePlay}
        onSpeed={player.setSpeed}
      />

      <footer className="foot">
        <p>
          说明：节点按原始下标从左到右摆放，方便观察指针变化；<code>prev = null</code>、<code>next = null</code> 时用 ∅ 表示。循环结束时{' '}
          <code>curr</code> 为 null，<code>prev</code> 就是新的头节点。
        </p>
      </footer>
    </DemoRoot>
  )
}
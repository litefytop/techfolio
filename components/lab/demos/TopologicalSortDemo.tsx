'use client'

import { useMemo, useState } from 'react'

import {
  DemoRoot,
  LabExplain,
  LabHero,
  LabPlayback,
  PresetButtons,
  useLabPlayer,
  type StepInfo,
} from '../demo-ui'

interface EdgeRef {
  from: number
  to: number
  idx: number
}

interface Frame {
  action: string
  indeg: number[]
  state: number[]
  queue: number[]
  order: number[]
  activeEdge: number | null
  current: number | null
  target: number | null
  becameZero: boolean
  ok: boolean | null
  cycle: number[]
}

const PRESETS = [
  { label: '课程安排', edges: 'A -> C\nB -> C\nB -> D\nC -> E\nD -> E\nC -> F\nE -> G\nF -> G' },
  { label: '四节点菱形', edges: 'A -> B\nA -> C\nB -> D\nC -> D' },
  { label: '依赖链', edges: '1 -> 2\n2 -> 3\n3 -> 4\n4 -> 5' },
  { label: '存在环', edges: 'E -> A\nA -> B\nB -> C\nC -> A\nC -> D' },
]

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`

function buildTrace(nodes: string[], rawEdges: { from: string; to: string }[]) {
  const n = nodes.length
  const adj: number[][] = []
  for (let i = 0; i < n; i++) adj.push([])
  const indeg = new Array<number>(n).fill(0)
  const edgeList: EdgeRef[] = []
  for (const e of rawEdges) {
    const a = nodes.indexOf(e.from)
    const b = nodes.indexOf(e.to)
    if (a === -1 || b === -1) continue
    edgeList.push({ from: a, to: b, idx: edgeList.length })
    adj[a].push(edgeList.length - 1)
    indeg[b]++
  }
  const state = new Array<number>(n).fill(0)
  const queue: number[] = []
  const order: number[] = []
  const frames: Frame[] = []
  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({
      action,
      indeg: indeg.slice(),
      state: state.slice(),
      queue: queue.slice(),
      order: order.slice(),
      activeEdge: null,
      current: null,
      target: null,
      becameZero: false,
      ok: null,
      cycle: [],
      ...extra,
    })
  }
  for (let i = 0; i < n; i++) {
    if (indeg[i] === 0) {
      state[i] = 1
      queue.push(i)
    }
  }
  snap('init')
  while (queue.length) {
    const u = queue.shift()!
    state[u] = 2
    order.push(u)
    snap('dequeue', { current: u })
    for (let j = 0; j < adj[u].length; j++) {
      const e = edgeList[adj[u][j]]
      const v = e.to
      indeg[v]--
      const zero = indeg[v] === 0
      if (zero && state[v] === 0) {
        state[v] = 1
        queue.push(v)
      }
      snap('relax', { current: u, target: v, activeEdge: e.idx, becameZero: zero })
    }
  }
  if (order.length === n) {
    snap('done', { ok: true, order: order.slice() })
  } else {
    const cycle: number[] = []
    for (let i = 0; i < n; i++) if (state[i] !== 2) cycle.push(i)
    snap('done', { ok: false, order: order.slice(), cycle })
  }
  return { frames, order: order.slice(), ok: order.length === n, nodes, edges: edgeList }
}

function layout(nodes: string[], edges: EdgeRef[]) {
  const n = nodes.length
  const adj: number[][] = []
  const indeg = new Array<number>(n).fill(0)
  for (let i = 0; i < n; i++) adj.push([])
  edges.forEach((e) => {
    adj[e.from].push(e.to)
    indeg[e.to]++
  })
  const level = new Array<number>(n).fill(0)
  const q: number[] = []
  const deg = indeg.slice()
  for (let i = 0; i < n; i++) if (deg[i] === 0) q.push(i)
  let maxLevel = 0
  let processed = 0
  while (q.length) {
    const u = q.shift()!
    processed++
    if (level[u] > maxLevel) maxLevel = level[u]
    for (const v of adj[u]) {
      if (level[u] + 1 > level[v]) level[v] = level[u] + 1
      if (--deg[v] === 0) q.push(v)
    }
  }
  const inCycle = new Array<boolean>(n).fill(false)
  if (processed < n) {
    for (let i = 0; i < n; i++) {
      if (deg[i] > 0) {
        inCycle[i] = true
        level[i] = maxLevel + 1
      }
    }
    maxLevel = maxLevel + 1
  }
  const cols: Record<number, number[]> = {}
  for (let i = 0; i < n; i++) (cols[level[i]] = cols[level[i]] || []).push(i)
  const maxRows = Math.max(...Object.keys(cols).map((lv) => cols[Number(lv)].length))
  const colGap = 150
  const rowGap = 104
  const padX = 64
  const padY = 46
  const W = Math.max(360, padX * 2 + maxLevel * colGap)
  const H = padY * 2 + (maxRows - 1) * rowGap
  const pos = new Array<{ x: number; y: number; level: number; cycle: boolean }>(n)
  Object.keys(cols).forEach((lv) => {
    const list = cols[Number(lv)]
    const x = padX + Number(lv) * colGap
    const totalH = (list.length - 1) * rowGap
    const startY = (H - totalH) / 2
    list.forEach((idx, row) => {
      pos[idx] = { x, y: startY + row * rowGap, level: Number(lv), cycle: inCycle[idx] }
    })
  })
  return { pos, W, H, inCycle }
}

function describe(f: Frame, nodes: string[], edges: EdgeRef[]): StepInfo {
  switch (f.action) {
    case 'init':
      return {
        kind: '初始化',
        kindCls: 'neutral',
        title: '统计每个节点的入度，入度为 0 的节点全部入队',
        desc: `入度 = 有几条边指向这个节点。入度为 0 的节点没有任何前置依赖，可以直接排在前面。当前入队：${f.queue.length ? f.queue.map((i) => tok(nodes[i], 'j')).join('、') : '无（所有节点入度都大于 0）'}。`,
        formula: `队列：${k(f.queue.map((i) => nodes[i]).join(' ') || '空')}`,
      }
    case 'dequeue':
      return {
        kind: '出队输出',
        kindCls: 'ok',
        title: `队头 ${nodes[f.current!]} 出队，加入拓扑序`,
        desc: `${tok(nodes[f.current!], 'match')} 的入度为 0，说明它的所有前驱都已经排好了。把它输出到拓扑序的第 ${f.order.length} 位，接下来处理它射出去的每一条边（它的后继）。`,
        formula: `输出 ${k(nodes[f.current!])} &nbsp;→&nbsp; 拓扑序：${k(f.order.map((i) => nodes[i]).join(' → '))}`,
      }
    case 'relax': {
      const u = nodes[f.current!]
      const v = nodes[f.target!]
      const tail = f.becameZero
        ? `入度变成 <b>0</b>，说明 ${tok(v, 'j')} 的前驱都处理完了，可以入队。`
        : `入度还剩下 ${f.indeg[f.target!]}，暂时不能入队，等其它前驱也被输出。`
      return {
        kind: '删边减入度',
        kindCls: f.becameZero ? 'ok' : 'warn',
        title: `删除边 ${u} → ${v}：${v} 的入度减 1`,
        desc: `刚输出 ${tok(u, 'i')}，它到 ${tok(v, 'j')} 的这条依赖已经满足，删掉这条边，${k(`indeg[${v}]`)} 减 1。${tail}`,
        formula: `${k(`indeg[${v}]`)}: ${f.indeg[f.target!] + 1} → <b>${f.indeg[f.target!]}</b>${f.becameZero ? ' &nbsp;→&nbsp; 入队' : ''}`,
      }
    }
    default:
      if (f.ok) {
        return {
          kind: '完成',
          kindCls: 'ok-strong',
          title: '所有节点都已输出：得到一个合法拓扑序',
          desc: `拓扑序：${k(f.order.map((i) => nodes[i]).join(' → '))}。任意一条边 ${k('u → v')} 都满足 u 排在 v 前面。每个节点出队一次、每条边处理一次，时间复杂度 ${k('O(V + E)')}。`,
          formula: `${k(f.order.map((i) => nodes[i]).join(' → '))} &nbsp; ${k('O(V + E)')}`,
        }
      }
      return {
        kind: '检测到环',
        kindCls: 'bad',
        title: `队列空了，但还有 ${f.cycle.length} 个节点没输出：图中有环`,
        desc: `剩下的节点 ${f.cycle.map((i) => tok(nodes[i], 'bad')).join('、')} 入度都不为 0，它们（直接或间接）互相依赖形成环，环上的节点谁都不能先输出。所以这个图不存在拓扑序，可以用来判断有向图是否有环。`,
        formula: `${k(`已输出 ${f.order.length} / ${nodes.length}`)} &nbsp;→&nbsp; 剩余节点在环上`,
      }
  }
}

function parseGraph(raw: string) {
  const chunks = raw
    .split(/[\n,，;；]+/)
    .map((x) => x.trim())
    .filter((x) => x.length)
  const errs: string[] = []
  if (!chunks.length) errs.push('至少需要一条边，例如 A -> B')
  if (chunks.length > 20) errs.push(`最多 20 条边（当前 ${chunks.length} 条）`)
  const re = /^([A-Za-z0-9_\u4e00-\u9fa5]+)\s*(?:->|→|>)\s*([A-Za-z0-9_\u4e00-\u9fa5]+)$/
  const edges: { from: string; to: string }[] = []
  const seen: Record<string, boolean> = {}
  for (let i = 0; i < chunks.length; i++) {
    const m = re.exec(chunks[i])
    if (!m) {
      errs.push(`第 ${i + 1} 条「${chunks[i]}」格式不对，应为 A -> B`)
      continue
    }
    if (m[1] === m[2]) {
      errs.push(`「${chunks[i]}」是自环，节点不能指向自己`)
      continue
    }
    const key = `${m[1]}->${m[2]}`
    if (seen[key]) continue
    seen[key] = true
    edges.push({ from: m[1], to: m[2] })
    if (edges.length > 20) break
  }
  const nodes: string[] = []
  edges.forEach((e) => {
    if (!nodes.includes(e.from)) nodes.push(e.from)
    if (!nodes.includes(e.to)) nodes.push(e.to)
  })
  if (nodes.length > 10) errs.push(`最多 10 个节点（当前 ${nodes.length} 个）`)
  if (!edges.length && !errs.length) errs.push('没有解析出有效的边')
  return { errs, edges, nodes, raw }
}

export default function TopologicalSortDemo() {
  const initial = useMemo(() => parseGraph(PRESETS[0].edges), [])
  const [text, setText] = useState(PRESETS[0].edges)
  const [data, setData] = useState({ nodes: initial.nodes, edges: initial.edges as { from: string; to: string }[] })
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(data.nodes, data.edges), [data])
  const lay = useMemo(() => layout(trace.nodes, trace.edges), [trace])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const { nodes, edges, pos, W, H } = { nodes: trace.nodes, edges: trace.edges, ...lay }

  const apply = (value = text) => {
    const parsed = parseGraph(value)
    if (parsed.errs.length) {
      setError(`${parsed.errs.join('；')}。`)
      return
    }
    setError('')
    setData({ nodes: parsed.nodes, edges: parsed.edges })
    setRunId((x) => x + 1)
  }

  const info = describe(f, nodes, edges)

  const stats: { text: string; value: string | number; cls?: string }[] = [
    { text: '节点', value: nodes.length },
    { text: '边', value: edges.length },
    { text: '已输出', value: `${f.order.length} / ${nodes.length}`, cls: 'is-green' },
    { text: '队列长度', value: f.queue.length, cls: 'is-amber' },
  ]
  if (f.current != null) stats.push({ text: '当前', value: nodes[f.current], cls: 'is-brand' })

  return (
    <DemoRoot id="topological-sort">
      <LabHero
        badge="图 · 拓扑排序 · 算法可视化"
        title="拓扑排序（Kahn 算法）可视化"
        sub={
          <>
            不断找出<b>入度为 0</b> 的节点（没有还没处理的前驱），把它输出并删掉它射出的边；如果最后还有节点没输出，说明图里有环。
          </>
        }
        pills={['入度表 + 队列', '处理一个点 → 邻居入度减 1', '时间 O(V + E)', '顺带判环']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="edgesInput">
            有向边列表
            <small>每行一条：A -&gt; B（也支持 A→B 或 A&gt;B；节点 ≤ 10 个，边 ≤ 20 条）</small>
          </label>
          <textarea
            id="edgesInput"
            spellCheck={false}
            autoComplete="off"
            rows={6}
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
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
            presets={PRESETS.map((p) => ({ label: p.label, title: p.edges.replace(/\n/g, '  ') }))}
            active={(idx) => PRESETS[idx].edges === text.trim()}
            onPick={(idx) => {
              setText(PRESETS[idx].edges)
              apply(PRESETS[idx].edges)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="graph-wrap" id="graphWrap">
          <svg
            className="graph"
            id="graph"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="有向图"
            viewBox={`0 0 ${W} ${H}`}
            width={W}
            height={H}
            style={{ maxWidth: 'none' }}
          >
            <defs>
              <marker id="ar" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
              </marker>
              <marker id="ar-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#d97706" />
              </marker>
              <marker id="ar-u" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#cbd5e1" />
              </marker>
              <marker id="ar-c" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#f87171" />
              </marker>
            </defs>
            {edges.map((e, idx) => {
              const a = pos[e.from]
              const b = pos[e.to]
              const r = 27
              let d: string
              if (e.from === e.to) {
                d = `M ${a.x - 6} ${a.y - r} C ${a.x - 28} ${a.y - r - 34}, ${a.x + 28} ${a.y - r - 34}, ${a.x + 6} ${a.y - r}`
              } else {
                const dx = b.x - a.x
                const dy = b.y - a.y
                const len = Math.max(1, Math.hypot(dx, dy))
                const ux = dx / len
                const uy = dy / len
                const sx = a.x + ux * (r + 2)
                const sy = a.y + uy * (r + 2)
                const ex = b.x - ux * (r + 7)
                const ey = b.y - uy * (r + 7)
                const mx = (sx + ex) / 2
                const my = (sy + ey) / 2
                let nx = -uy
                let ny = ux
                if (ny < 0) {
                  nx = -nx
                  ny = -ny
                }
                const backward = b.level <= a.level
                const sameCol = Math.abs(b.x - a.x) < 1
                const off = backward ? (sameCol ? 58 : 42) : 0
                d =
                  off > 0
                    ? `M ${sx} ${sy} Q ${mx + nx * off} ${my + ny * off} ${ex} ${ey}`
                    : `M ${sx} ${sy} L ${ex} ${ey}`
              }
              let cls = 'edge'
              let marker = 'ar'
              if (f.activeEdge === idx) {
                cls += ' edge-active'
                marker = 'ar-a'
              } else if (f.state[e.from] === 2) {
                cls += ' edge-used'
                marker = 'ar-u'
              }
              if (f.action === 'done' && f.ok === false && f.cycle.includes(e.from) && f.cycle.includes(e.to)) {
                cls += ' edge-cycle'
                marker = 'ar-c'
              }
              return <path key={idx} className={cls} d={d} markerEnd={`url(#${marker})`} />
            })}
            {nodes.map((node, i) => {
              const p = pos[i]
              const cls = ['gnode']
              if (f.action === 'done' && f.ok === false && f.cycle.includes(i)) cls.push('is-cycle')
              else if (f.state[i] === 2) cls.push('is-done')
              else if (f.state[i] === 1) cls.push('is-queued')
              if (f.current === i && f.action !== 'done') cls.push('is-current')
              if (f.target === i && f.action === 'relax') cls.push('is-target')
              const label = node.length > 3 ? `${node.slice(0, 3)}…` : node
              const fs = node.length > 2 ? 11 : 16
              return (
                <g key={i} className={cls.join(' ')} transform={`translate(${p.x},${p.y})`}>
                  <circle className="body" r="27" />
                  <text className="gid" style={{ fontSize: `${fs}px` }}>
                    {label}
                  </text>
                  <g transform="translate(19,-19)">
                    <circle className="badge-bg" r="10.5" />
                    <text className="badge-t" y="0.5">
                      {f.indeg[i]}
                    </text>
                  </g>
                </g>
              )
            })}
          </svg>
        </div>
        <div className="chips-row" id="queueRow">
          <span className="chips-label">队列（队头 → 队尾）</span>
          {!f.queue.length ? (
            <span className="chip2 none">空</span>
          ) : (
            f.queue.map((i, idx) => (
              <span key={i} className={`chip2 q${idx === 0 ? ' front' : ''}`}>
                {nodes[i]}
              </span>
            ))
          )}
        </div>
        <div className="chips-row" id="orderRow">
          <span className="chips-label">拓扑序</span>
          {!f.order.length ? (
            <span className="chip2 none">还没有输出</span>
          ) : (
            f.order.map((i, idx) => (
              <span key={idx} className={`chip2 o${f.action === 'dequeue' && idx === f.order.length - 1 ? ' now' : ''}`}>
                {nodes[i]}
              </span>
            ))
          )}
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
            <i className="sw sw-wait" />未处理（徽标 = 当前入度）
          </span>
          <span className="lg">
            <i className="sw sw-queued" />入度为 0，已在队列
          </span>
          <span className="lg">
            <i className="sw sw-cur" />当前出队
          </span>
          <span className="lg">
            <i className="sw sw-done" />已输出到拓扑序
          </span>
          <span className="lg">
            <i className="sw sw-cycle" />环上的节点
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
          说明：边 <code>u -&gt; v</code> 表示「u 必须在 v 之前完成」。队列里同时有多个入度为 0 的节点时，按节点首次出现的顺序取队头；拓扑序可能不唯一。
        </p>
      </footer>
    </DemoRoot>
  )
}
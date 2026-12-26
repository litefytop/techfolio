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

interface RawEdge {
  from: string
  to: string
  w: number
}

interface EdgeRef {
  a: number
  b: number
  w: number
  idx: number
}

interface Frame {
  action: string
  dist: number[]
  prev: number[]
  done: boolean[]
  current: number | null
  target: number | null
  edge: number | null
  w: number
  cand: number | null
  old: number | null
  improved: boolean
  start: number
  order: number[]
  round: number
}

const PRESETS = [
  {
    label: '经典 6 节点',
    start: 'A',
    edges: 'A -> B 7\nA -> C 9\nA -> F 14\nB -> C 10\nB -> D 15\nC -> D 11\nC -> F 2\nD -> E 6\nE -> F 9',
  },
  {
    label: '小图',
    start: 'A',
    edges: 'A -> B 1\nA -> C 4\nB -> C 2\nB -> D 6\nC -> D 3',
  },
  {
    label: '需要多次更新',
    start: 'A',
    edges: 'A -> B 2\nA -> C 10\nB -> C 3\nB -> D 9\nC -> D 1',
  },
  {
    label: '含不可达节点',
    start: 'A',
    edges: 'A -> B 4\nB -> C 3\nD -> E 1',
  },
]

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const fmtD = (x: number | null | undefined) => (x === Infinity || x == null ? '∞' : String(x))

function buildTrace(nodes: string[], rawEdges: RawEdge[], startId: string) {
  const n = nodes.length
  const start = nodes.indexOf(startId)
  const adj: { to: number; w: number; edge: number }[][] = []
  for (let i = 0; i < n; i++) adj.push([])
  const edges: EdgeRef[] = []
  rawEdges.forEach((re) => {
    const a = nodes.indexOf(re.from)
    const b = nodes.indexOf(re.to)
    if (a === -1 || b === -1) return
    const idx = edges.length
    edges.push({ a, b, w: re.w, idx })
    adj[a].push({ to: b, w: re.w, edge: idx })
    adj[b].push({ to: a, w: re.w, edge: idx })
  })
  const dist = new Array<number>(n).fill(Infinity)
  const prev = new Array<number>(n).fill(-1)
  const done = new Array<boolean>(n).fill(false)
  const frames: Frame[] = []
  dist[start] = 0
  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({
      action,
      dist: dist.slice(),
      prev: prev.slice(),
      done: done.slice(),
      current: null,
      target: null,
      edge: null,
      w: 0,
      cand: null,
      old: null,
      improved: false,
      start,
      order: [],
      round: 0,
      ...extra,
    })
  }
  const pickMin = () => {
    let best = -1
    for (let i = 0; i < n; i++) {
      if (done[i] || dist[i] === Infinity) continue
      if (best === -1 || dist[i] < dist[best]) best = i
    }
    return best
  }
  snap('init', { order: [] })
  let round = 0
  for (let iter = 0; iter < n; iter++) {
    const u = pickMin()
    if (u === -1) break
    round++
    snap('pick', { current: u, round })
    done[u] = true
    snap('finalize', { current: u, round })
    for (const e of adj[u]) {
      const v = e.to
      if (done[v]) continue
      const cand = dist[u] + e.w
      const old = dist[v]
      const improved = cand < old
      if (improved) {
        dist[v] = cand
        prev[v] = u
      }
      snap('relax', { current: u, target: v, edge: e.edge, w: e.w, cand, old, improved, round })
    }
  }
  const order: number[] = []
  for (let i = 0; i < n; i++) if (done[i]) order.push(i)
  snap('done', { order, round })
  return { frames, dist: dist.slice(), prev: prev.slice(), edges, start }
}

function layout(nodes: string[], edges: EdgeRef[], start: number) {
  const n = nodes.length
  const adj: number[][] = []
  for (let i = 0; i < n; i++) adj.push([])
  edges.forEach((e) => {
    adj[e.a].push(e.b)
    adj[e.b].push(e.a)
  })
  const level = new Array<number>(n).fill(-1)
  const q = [start]
  level[start] = 0
  let maxLevel = 0
  while (q.length) {
    const u = q.shift()!
    for (const v of adj[u]) {
      if (level[v] === -1) {
        level[v] = level[u] + 1
        if (level[v] > maxLevel) maxLevel = level[v]
        q.push(v)
      }
    }
  }
  let hasUnreach = false
  for (let i = 0; i < n; i++) if (level[i] === -1) hasUnreach = true
  if (hasUnreach) {
    maxLevel++
    for (let i = 0; i < n; i++) if (level[i] === -1) level[i] = maxLevel
  }
  const cols: Record<number, number[]> = {}
  for (let i = 0; i < n; i++) (cols[level[i]] = cols[level[i]] || []).push(i)
  const maxRows = Math.max(...Object.keys(cols).map((lv) => cols[Number(lv)].length))
  const colGap = 150
  const rowGap = 108
  const padX = 70
  const padY = 50
  const W = Math.max(340, padX * 2 + maxLevel * colGap)
  const H = Math.max(170, padY * 2 + (maxRows - 1) * rowGap)
  const pos = new Array<{ x: number; y: number; level: number }>(n)
  Object.keys(cols).forEach((lv) => {
    const list = cols[Number(lv)]
    const x = padX + Number(lv) * colGap
    const totalH = (list.length - 1) * rowGap
    const startY = (H - totalH) / 2
    list.forEach((idx, row) => {
      pos[idx] = { x, y: startY + row * rowGap, level: Number(lv) }
    })
  })
  return { pos, W, H }
}

function describe(f: Frame, nodes: string[], edges: EdgeRef[]): StepInfo {
  switch (f.action) {
    case 'init':
      return {
        kind: '初始化',
        kindCls: 'neutral',
        title: `dist[${nodes[f.start]}] = 0，其余节点都是 ∞`,
        desc: `起点 ${tok(nodes[f.start], 'match')} 到自己距离为 0，其它节点暂时不可达（记作 ∞）。每一轮：从未锁定的节点中选 ${k('dist')} 最小的，锁定它，再用它去更新邻居的距离。`,
        formula: `dist = { ${nodes.map((x, i) => `${x}: ${i === f.start ? '0' : '∞'}`).join(', ')} }`,
      }
    case 'pick': {
      const u = f.current!
      return {
        kind: '选点',
        kindCls: 'warn',
        title: `第 ${f.round} 轮：在未锁定节点中选 dist 最小的 ${nodes[u]}（dist = ${f.dist[u]}）`,
        desc: `扫描所有还没锁定的节点：${tok(nodes[u], 'i')} 的 ${k(`dist = ${f.dist[u]}`)} 最小。因为边权非负，其它未锁定节点的距离只会更大，绕道到 ${nodes[u]} 不可能更短，所以它的最短路已经确定。`,
        formula: `${k('u = argmin dist[v]')} = ${k(nodes[u])} &nbsp; ${k(`dist[u] = ${f.dist[u]}`)}`,
      }
    }
    case 'finalize': {
      const u = f.current!
      return {
        kind: '锁定',
        kindCls: 'ok',
        title: `锁定 ${nodes[u]}：到它的最短距离就是 ${f.dist[u]}`,
        desc: `${tok(nodes[u], 'match')} 变成已确定（绿色），之后不再更新它的距离。${f.prev[u] !== -1 ? `它的最短路径前驱是 ${tok(nodes[f.prev[u]], 'i')}。` : '它是起点本身。'}接下来用它射出的边去松弛还没锁定的邻居。`,
        formula: `${k(`done[${nodes[u]}] = true`)} &nbsp; ${k(`dist[${nodes[u]}] = ${f.dist[u]}`)}${f.prev[u] !== -1 ? ` &nbsp; ${k(`prev = ${nodes[f.prev[u]]}`)}` : ''}`,
      }
    }
    case 'relax': {
      const u = nodes[f.current!]
      const v = nodes[f.target!]
      if (f.improved) {
        return {
          kind: '松弛成功',
          kindCls: 'ok-strong',
          title: `更新 dist[${v}]：从 ${fmtD(f.old)} 降到 ${f.cand}`,
          desc: `经过 ${tok(u, 'i')} 走到 ${tok(v, 'match')}：${k(`dist[${u}] + w(${u}, ${v}) = ${f.dist[f.current!]} + ${f.w} = ${f.cand}`)}，比 ${v} 原来的 ${fmtD(f.old)} 更短，所以更新 ${k(`dist[${v}] = ${f.cand}`)}，并记下前驱 ${k(`prev[${v}] = ${u}`)}。`,
          formula: `${k(`dist[${v}]`)}: ${fmtD(f.old)} → <b>${f.cand}</b> &nbsp; ${k(`prev[${v}] = ${u}`)}`,
        }
      }
      return {
        kind: '不更新',
        kindCls: 'neutral',
        title: `经 ${u} 到 ${v} 的候选 ${f.cand} 不比现在的 ${fmtD(f.old)} 更小`,
        desc: `经过 ${tok(u, 'i')} 到 ${tok(v, 'neutral')}：${k(`${f.dist[f.current!]} + ${f.w} = ${f.cand}`)}，不满足 ${k(`cand < dist[${v}] = ${fmtD(f.old)}`)}，保持原来的估计距离不变。`,
        formula: `${k(`${f.cand} ≥ ${fmtD(f.old)}`)} → ${k(`dist[${v}]`)} 不变`,
      }
    }
    default: {
      const reach: string[] = []
      const unreach: string[] = []
      for (let i = 0; i < nodes.length; i++) {
        if (f.dist[i] !== Infinity) reach.push(`${nodes[i]} = ${f.dist[i]}`)
        else unreach.push(nodes[i])
      }
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: '所有可达节点都已锁定，最短路计算完成',
        desc: `最终距离：${k(reach.join('，'))}${unreach.length ? `；节点 ${tok(unreach.join('、'), 'bad')} 从起点不可达，保持 ∞。` : '。'}每条边只在它的端点被锁定时松弛一次，朴素实现总复杂度 ${k('O(V²)')}。`,
        formula: `${k(reach.join('  '))}${unreach.length ? ` &nbsp; ${k(`${unreach.join(' ')} = ∞`)}` : ''}`,
      }
    }
  }
}

function parseGraph(rawEdges: string, rawStart: string) {
  const chunks = rawEdges
    .split(/[\n,，;；]+/)
    .map((x) => x.trim())
    .filter((x) => x.length)
  const errs: string[] = []
  if (!chunks.length) errs.push('至少需要一条边，例如 A -> B 7')
  if (chunks.length > 18) errs.push(`最多 18 条边（当前 ${chunks.length} 条）`)
  const re1 = /^([A-Za-z0-9_\u4e00-\u9fa5]+)\s*(?:->|→|>|-)\s*([A-Za-z0-9_\u4e00-\u9fa5]+)\s*[:：=\s]\s*(\d+(?:\.\d+)?)$/
  const re2 = /^([A-Za-z0-9_\u4e00-\u9fa5]+)\s+([A-Za-z0-9_\u4e00-\u9fa5]+)\s+(\d+(?:\.\d+)?)$/
  const edges: RawEdge[] = []
  const seen: Record<string, number> = {}
  for (let i = 0; i < chunks.length; i++) {
    const m = re1.exec(chunks[i]) || re2.exec(chunks[i])
    if (!m) {
      errs.push(`第 ${i + 1} 条「${chunks[i]}」格式不对，应为 A -> B 7`)
      continue
    }
    if (m[1] === m[2]) {
      errs.push(`「${chunks[i]}」两端是同一个节点`)
      continue
    }
    const w = Number(m[3])
    if (!(w >= 0)) {
      errs.push(`边权必须是非负数（第 ${i + 1} 条）`)
      continue
    }
    const key = [m[1], m[2]].sort().join('|')
    if (seen[key] !== undefined) continue
    seen[key] = edges.length
    edges.push({ from: m[1], to: m[2], w })
  }
  const nodes: string[] = []
  edges.forEach((e) => {
    if (!nodes.includes(e.from)) nodes.push(e.from)
    if (!nodes.includes(e.to)) nodes.push(e.to)
  })
  if (nodes.length > 9) errs.push(`最多 9 个节点（当前 ${nodes.length} 个）`)
  const startId = rawStart.trim()
  if (!startId) errs.push('请填写起点')
  else if (nodes.length && !nodes.includes(startId)) errs.push(`起点 ${startId} 不在边的节点里（可选：${nodes.join('、')}）`)
  if (!edges.length && !errs.length) errs.push('没有解析出有效的边')
  return { errs, edges, nodes, startId }
}

export default function DijkstraDemo() {
  const initial = useMemo(() => parseGraph(PRESETS[0].edges, PRESETS[0].start), [])
  const [edgesText, setEdgesText] = useState(PRESETS[0].edges)
  const [startText, setStartText] = useState(PRESETS[0].start)
  const [data, setData] = useState({ nodes: initial.nodes, edges: initial.edges as RawEdge[], startId: initial.startId })
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(data.nodes, data.edges, data.startId), [data])
  const lay = useMemo(() => layout(data.nodes, trace.edges, trace.start), [trace, data.nodes])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const nodes = data.nodes
  const edges = trace.edges
  const { pos, W, H } = lay

  const apply = (ev = edgesText, sv = startText) => {
    const parsed = parseGraph(ev, sv)
    if (parsed.errs.length) {
      setError(`${parsed.errs.join('；')}。`)
      return
    }
    setError('')
    setData({ nodes: parsed.nodes, edges: parsed.edges, startId: parsed.startId })
    setRunId((x) => x + 1)
  }

  const info = describe(f, nodes, edges)
  const doneCount = f.done.filter(Boolean).length
  const stats: { text: string; value: string | number; cls?: string }[] = [
    { text: '已锁定', value: `${doneCount} / ${nodes.length}`, cls: 'is-green' },
    { text: '轮次', value: f.round, cls: 'is-brand' },
  ]
  if (f.current != null) stats.push({ text: '当前', value: nodes[f.current], cls: 'is-amber' })
  if (f.action === 'relax')
    stats.push({
      text: '候选',
      value: `${nodes[f.current!]} → ${nodes[f.target!]} = ${f.cand}`,
      cls: f.improved ? 'is-green' : '',
    })

  return (
    <DemoRoot id="dijkstra">
      <LabHero
        badge="图 · 最短路 · 算法可视化"
        title="Dijkstra 最短路径可视化"
        sub={
          <>
            每轮从「还没确定的节点」里挑 <code>dist</code> 最小的那个并锁定它，再用它去<b>松弛</b>（更新）所有邻居的距离——边权非负时，先锁定的距离一定已经最短。
          </>
        }
        pills={['贪心 + 松弛', 'dist 数组 + 前驱', 'O(V²) 朴素版', '要求边权非负']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="edgesInput">
            无向带权边
            <small>每行一条：A -&gt; B 7（也支持 A B 7；节点 ≤ 9 个，边 ≤ 18 条，权重为非负数）</small>
          </label>
          <textarea
            id="edgesInput"
            spellCheck={false}
            autoComplete="off"
            rows={8}
            value={edgesText}
            onChange={(e) => setEdgesText(e.currentTarget.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="startInput">起点 start</label>
          <input
            id="startInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 A"
            value={startText}
            onChange={(e) => setStartText(e.currentTarget.value)}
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
            presets={PRESETS.map((p) => ({ label: p.label, title: p.edges.replace(/\n/g, '  ') }))}
            active={(idx) => PRESETS[idx].edges === edgesText.trim() && PRESETS[idx].start === startText.trim()}
            onPick={(idx) => {
              const p = PRESETS[idx]
              setEdgesText(p.edges)
              setStartText(p.start)
              apply(p.edges, p.start)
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
            aria-label="带权无向图"
            viewBox={`0 0 ${W} ${H}`}
            width={W}
            height={H}
          >
            <defs>
              <marker id="d-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
              </marker>
              <marker id="d-ar-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#d97706" />
              </marker>
              <marker id="d-ar-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#16a34a" />
              </marker>
            </defs>
            {edges.map((e, idx) => {
              const a = pos[e.a]
              const b = pos[e.b]
              const R = 30
              const dx = b.x - a.x
              const dy = b.y - a.y
              const len = Math.max(1, Math.hypot(dx, dy))
              const ux = dx / len
              const uy = dy / len
              const sx = a.x + ux * (R + 1)
              const sy = a.y + uy * (R + 1)
              const ex = b.x - ux * (R + 1)
              const ey = b.y - uy * (R + 1)
              let nx = -uy
              let ny = ux
              if (ny < 0) {
                nx = -nx
                ny = -ny
              }
              const sameCol = Math.abs(b.x - a.x) < 1
              const off = sameCol ? 34 : 0
              const mx = (sx + ex) / 2
              const my = (sy + ey) / 2
              const d =
                off > 0
                  ? `M ${sx} ${sy} Q ${mx + nx * off} ${my + ny * off} ${ex} ${ey}`
                  : `M ${sx} ${sy} L ${ex} ${ey}`
              const isTree = f.prev[e.a] === e.b || f.prev[e.b] === e.a
              let cls = 'edge2'
              let marker = 'url(#d-ar)'
              if (f.edge === idx && f.action === 'relax') {
                cls += f.improved ? ' edge-improved' : ' edge-active'
                marker = f.improved ? 'url(#d-ar-g)' : 'url(#d-ar-a)'
              } else if (isTree && f.dist[e.a] !== Infinity && f.dist[e.b] !== Infinity) {
                cls += ' edge-tree'
                marker = 'url(#d-ar-g)'
              }
              const lx = off > 0 ? (mx + mx + nx * off) / 2 : mx
              const ly = off > 0 ? (my + my + ny * off) / 2 : my
              const on = f.edge === idx && f.action === 'relax'
              return (
                <g key={idx}>
                  <path className={cls} d={d} markerEnd={marker} markerStart={marker} />
                  <text className={`wlabel${on ? ' on' : ''}`} x={lx} y={ly - 7}>
                    {e.w}
                  </text>
                </g>
              )
            })}
            {nodes.map((node, i) => {
              const p = pos[i]
              const cls = ['gnode2']
              if (f.done[i]) cls.push('is-done')
              else if (f.dist[i] !== Infinity) cls.push('is-tentative')
              if (f.current === i && f.action !== 'done') cls.push('is-current')
              if (f.target === i && f.action === 'relax') cls.push('is-target')
              if (f.action === 'relax' && f.improved && f.target === i) cls.push('is-improved')
              if (i === f.start) cls.push('is-start')
              return (
                <g key={i} className={cls.join(' ')} transform={`translate(${p.x},${p.y})`}>
                  <circle className="body" r={30} />
                  <text className="gid" y={-5}>
                    {node}
                  </text>
                  <text className="gdist" y={12}>
                    {fmtD(f.dist[i])}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
        <div className="chips-row" id="distRow">
          <span className="chips-label">dist 数组</span>
          {nodes.map((node, i) => {
            let cls = 'dchip'
            if (f.action === 'done' || f.done[i]) cls += ' done'
            else if (f.current === i && f.action !== 'done') cls += ' cur'
            else if (f.dist[i] !== Infinity) cls += ' tent'
            return (
              <span key={i} className={cls}>
                <span>{node}</span>
                <span className="dv">{fmtD(f.dist[i])}</span>
              </span>
            )
          })}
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
            <i className="sw sw-wait" />距离还是 ∞ / 未确定
          </span>
          <span className="lg">
            <i className="sw sw-tent" />已有估计距离（未锁定）
          </span>
          <span className="lg">
            <i className="sw sw-cur" />本轮选中
          </span>
          <span className="lg">
            <i className="sw sw-done" />已锁定（最短路确定）
          </span>
          <span className="lg">
            <i className="sw sw-edge" />最短路树上的边
          </span>
          <span className="lg">
            <i className="sw sw-edge2" />正在松弛的边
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
          说明：这里的图是<b>无向图</b>，每条边两个方向都能走；演示采用朴素 O(V²) 写法（每轮线性扫描找最小 <code>dist</code>），优先队列优化后是 O((V + E) log V)。
        </p>
      </footer>
    </DemoRoot>
  )
}
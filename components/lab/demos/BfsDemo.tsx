'use client'

import { useMemo, useState, type CSSProperties } from 'react'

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

interface Cell {
  r: number
  c: number
}

interface Frame {
  action: string
  dist: number[][]
  state: number[][]
  queue: Cell[]
  visitedCount: number
  start: Cell | null
  end: Cell | null
  current?: Cell
  from?: Cell
  v?: Cell
  path?: Cell[]
  reachable?: boolean
  found?: Cell | null
}

const PRESETS = [
  { label: '经典绕墙', rows: ['S...#....', '.##.#.##.', '....#..#.', '.##.##.#.', '.#.....#.', '...###..E'] },
  { label: '直来直去', rows: ['S.......', '.######.', '.......E'] },
  { label: '多岔路', rows: ['S..#.....', '.#.#.###.', '...#.#...', '.###.#.#.', '.....#..E'] },
  { label: '无解', rows: ['S....#....', '.###.#.##.', '.....#..#.', '.##.##..#.', '.....#..#.', '.###.#.##E'] },
]

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const coord = (p: Cell) => `(${p.r}, ${p.c})`

function buildTrace(rows: string[]) {
  const R = rows.length
  const C = rows[0].length
  let start: Cell | null = null
  let end: Cell | null = null
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (rows[r][c] === 'S') start = { r, c }
      if (rows[r][c] === 'E') end = { r, c }
    }
  const dist: number[][] = []
  const state: number[][] = []
  for (let r = 0; r < R; r++) {
    dist.push(new Array(C).fill(-1))
    state.push(new Array(C).fill(0))
  }
  const frames: Frame[] = []
  const queue: Cell[] = []
  const DIRS = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ]
  let visitedCount = 0

  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({
      action,
      dist: dist.map((row) => row.slice()),
      state: state.map((row) => row.slice()),
      queue: queue.map((p) => ({ r: p.r, c: p.c })),
      visitedCount,
      start,
      end,
      ...extra,
    })
  }
  const parent: Cell[][] = []
  for (let r = 0; r < R; r++) {
    parent.push([])
    for (let c = 0; c < C; c++) parent[r].push({ r: -1, c: -1 })
  }
  const pathTo = (p: Cell) => {
    const path: Cell[] = []
    let x = p.r
    let y = p.c
    while (x !== -1) {
      path.push({ r: x, c: y })
      const nx = parent[x][y]
      if (nx.r === -1) break
      x = nx.r
      y = nx.c
    }
    return path.reverse()
  }

  if (!start || !end) {
    snap('done', { reachable: false, path: [], found: null })
    return { frames, dist: -1, path: [] as Cell[], start, end }
  }

  dist[start.r][start.c] = 0
  state[start.r][start.c] = 1
  queue.push(start)
  snap('start', { current: start })

  let found: Cell | null = null
  while (queue.length) {
    const u = queue.shift()!
    state[u.r][u.c] = 2
    visitedCount++
    if (u.r === end.r && u.c === end.c) {
      found = u
      snap('found', { current: u, path: pathTo(u) })
      break
    }
    snap('dequeue', { current: u })
    for (const [dr, dc] of DIRS) {
      const nr = u.r + dr
      const nc = u.c + dc
      if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue
      if (rows[nr][nc] === '#') continue
      if (dist[nr][nc] !== -1) continue
      dist[nr][nc] = dist[u.r][u.c] + 1
      parent[nr][nc] = { r: u.r, c: u.c }
      state[nr][nc] = 1
      queue.push({ r: nr, c: nc })
      snap('discover', { current: u, from: u, v: { r: nr, c: nc } })
    }
  }
  if (found) {
    snap('done', { reachable: true, path: pathTo(found), found })
    return { frames, dist: dist[found.r][found.c], path: pathTo(found) }
  }
  snap('done', { reachable: false, path: [], found: null })
  return { frames, dist: -1, path: [] as Cell[] }
}

function describe(f: Frame): StepInfo {
  switch (f.action) {
    case 'start':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: `起点 ${coord(f.start!)} 入队，距离记为 0`,
        desc: `把起点加入队列并令 ${k(`dist[${coord(f.start!)}] = 0`)}。BFS 用一个队列保存「已发现但还没展开」的格子，每次只从队头取出一个来展开它的四个邻居。`,
        formula: `${k(`queue = [${coord(f.start!)}]`)} &nbsp; ${k('dist = 0')}`,
      }
    case 'dequeue': {
      const u = f.current!
      return {
        kind: '出队',
        kindCls: 'warn',
        title: `队头出队：展开 ${coord(u)}（距离 ${f.dist[u.r][u.c]}）`,
        desc: `从队头取出 ${tok(coord(u), 'i')}，它的距离是 ${k(String(f.dist[u.r][u.c]))}。按「上、右、下、左」检查四个邻居：越界、是墙或已经访问过的直接跳过，没访问过的会在下一步入队。`,
        formula: `${k(`u = queue.shift() = ${coord(u)}`)} &nbsp; ${k(`dist[u] = ${f.dist[u.r][u.c]}`)}`,
      }
    }
    case 'discover': {
      const v = f.v!
      const u = f.from!
      return {
        kind: '发现邻居',
        kindCls: 'ok',
        title: `邻居 ${coord(v)} 第一次被访问：入队，距离 = ${f.dist[v.r][v.c]}`,
        desc: `从 ${k(coord(u))} 走到 ${tok(coord(v), 'match')}，它之前没被访问过（${k('dist = -1')}）。记下 ${k(`dist[${coord(v)}] = dist[${coord(u)}] + 1 = ${f.dist[v.r][v.c]}`)}，标记为已入队并放进队尾。`,
        formula: `${k(`dist[${coord(v)}]`)} = ${f.dist[u.r][u.c]} + 1 = <b>${f.dist[v.r][v.c]}</b> &nbsp;→&nbsp; 入队`,
      }
    }
    case 'found':
      return {
        kind: '找到终点',
        kindCls: 'ok-strong',
        title: `出队的是终点 ${coord(f.end!)}！最短距离 = ${f.dist[f.end!.r][f.end!.c]}`,
        desc: `按层扩散保证了格子第一次被访问时距离已经最短。终点 ${tok(coord(f.end!), 'match')} 的距离是 <b>${f.dist[f.end!.r][f.end!.c]}</b>，说明最少走 ${f.dist[f.end!.r][f.end!.c]} 步。沿每个格子记录的「从哪来」一路回溯，就得到绿色最短路。`,
        formula: `${k(`dist[E] = ${f.dist[f.end!.r][f.end!.c]}`)} &nbsp; ${k(`路径长度（格子数）= ${f.path!.length}`)}`,
      }
    default:
      if (!f.reachable) {
        return {
          kind: '无解',
          kindCls: 'bad',
          title: '队列空了，终点仍不可达',
          desc: `所有能到达的格子都已经展开，队列为空，但终点 ${tok(coord(f.end!), 'bad')} 从没被访问到：起点和终点被墙隔开了，返回 −1。`,
          formula: `${k('queue = []')} → ${k('return -1')}`,
        }
      }
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: `最短路已找出：长度 ${f.dist[f.end!.r][f.end!.c]} 步`,
        desc: `绿色路径：${f.path!.map(coord).join(' → ')}，共 <b>${f.dist[f.end!.r][f.end!.c]}</b> 步。每个格子最多入队、出队一次，所以时间复杂度 ${k('O(R × C)')}，空间复杂度同样是 ${k('O(R × C)')}。`,
        formula: `${k(`最短距离 = ${f.dist[f.end!.r][f.end!.c]}`)} &nbsp; ${k(`访问格子数 = ${f.visitedCount}`)}`,
      }
  }
}

function parseGrid(text: string): { ok: true; lines: string[] } | { ok: false; error: string } {
  const lines = text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x.length)
  const errs: string[] = []
  if (!lines.length) errs.push('网格不能为空')
  if (lines.length > 10) errs.push(`最多 10 行（当前 ${lines.length} 行）`)
  const C = lines.length ? lines[0].length : 0
  if (C > 14) errs.push(`每行最多 14 列（当前 ${C} 列）`)
  if (C < 3 && lines.length) errs.push('每行至少 3 列')
  if (lines.length && lines.length < 3) errs.push('至少 3 行')
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].length !== C) {
      errs.push(`第 ${i + 1} 行长度是 ${lines[i].length}，和其它行（${C}）不一致`)
      break
    }
    if (/[^#.SE]/.test(lines[i])) {
      errs.push(`第 ${i + 1} 行含有非法字符，只能用 # . S E`)
      break
    }
  }
  let sCount = 0
  let eCount = 0
  for (const ln of lines) for (const ch of ln) if (ch === 'S') sCount++
  for (const ln of lines) for (const ch of ln) if (ch === 'E') eCount++
  if (lines.length && sCount !== 1) errs.push(`必须恰好有一个起点 S（当前 ${sCount} 个）`)
  if (lines.length && eCount !== 1) errs.push(`必须恰好有一个终点 E（当前 ${eCount} 个）`)
  if (errs.length) return { ok: false, error: `${errs.join('；')}。` }
  return { ok: true, lines }
}

export default function BfsDemo() {
  const [input, setInput] = useState(PRESETS[0].rows.join('\n'))
  const [rows, setRows] = useState(PRESETS[0].rows)
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(rows), [rows])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const R = rows.length
  const C = rows[0].length
  const gap = C > 10 ? 4 : 6
  const { ref: wrapRef, cell } = useFitCell(C, { min: 22, max: 46, gap, padding: 8 })

  const apply = (text = input) => {
    const parsed = parseGrid(text)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setError('')
    setRows(parsed.lines)
    setRunId((x) => x + 1)
  }

  const pathSet = new Set<number>()
  if (f.path) f.path.forEach((p) => pathSet.add(p.r * 1000 + p.c))
  const showPath = f.action === 'found' || (f.action === 'done' && f.reachable)
  const info = describe(f)

  const stats: { text: string; value: string; cls?: string }[] = [
    { text: '起点', value: coord(f.start!), cls: 'is-brand' },
    { text: '终点', value: coord(f.end!) },
  ]
  if (f.current && f.action !== 'done') stats.push({ text: '当前', value: coord(f.current), cls: 'is-amber' })
  stats.push({ text: '队列长度', value: String(f.queue.length), cls: 'is-amber' })
  stats.push({ text: '已出队', value: `${f.visitedCount} / ${R * C}` })
  if (f.action === 'found' || (f.action === 'done' && f.reachable))
    stats.push({ text: '最短距离', value: String(f.dist[f.end!.r][f.end!.c]), cls: 'is-green' })

  return (
    <DemoRoot id="bfs">
      <LabHero
        badge="图 / 搜索 · 算法可视化"
        title="广度优先搜索（BFS）可视化"
        sub={
          <>
            从起点出发按<b>层</b>向外扩散：每次从队头取出一个格子，把四周没访问过的格子依次<b>入队</b>并记下距离——第一次到达终点时走过的步数就是最短路的长度。
          </>
        }
        pills={['队列：先进先出', '逐层扩散', '无权图最短路', '时间 O(R × C)']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="gridInput">
            网格地图
            <small>每行一个字符串：# 墙　. 空地　S 起点　E 终点（3–10 行，每行 3–14 列）</small>
          </label>
          <textarea
            id="gridInput"
            spellCheck={false}
            autoComplete="off"
            rows={7}
            value={input}
            onChange={(e) => setInput(e.currentTarget.value)}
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
            presets={PRESETS.map((p) => ({ label: p.label, title: p.rows.join(' / ') }))}
            active={(idx) => PRESETS[idx].rows.join('\n') === input.trim()}
            onPick={(idx) => {
              const txt = PRESETS[idx].rows.join('\n')
              setInput(txt)
              apply(txt)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="grid-wrap" ref={wrapRef}>
          <div
            className="grid"
            id="grid"
            style={{ '--gc': `${cell}px`, '--g': `${gap}px`, gridTemplateColumns: `repeat(${C}, var(--gc))` } as CSSProperties}
          >
            {rows.flatMap((row, r) =>
              [...row].map((ch, c) => {
                const cls = ['gcell']
                if (ch === '#') cls.push('wall')
                if (ch === 'S') cls.push('start')
                if (ch === 'E') cls.push('end')
                const st = f.state[r][c]
                if (st === 1) cls.push('frontier')
                if (st === 2) cls.push('visited')
                if (f.current && f.current.r === r && f.current.c === c && f.action !== 'done') cls.push('current')
                if (f.action === 'discover' && f.v && f.v.r === r && f.v.c === c) cls.push('discover')
                if (showPath && pathSet.has(r * 1000 + c)) cls.push('path')
                let label = ''
                const distNum = f.dist[r][c]
                if (ch === 'S') label = 'S'
                else if (ch === 'E') label = 'E'
                else if (ch !== '#' && st !== 0 && distNum >= 0) label = String(distNum)
                const d = ch !== '#' && distNum >= 0 && label !== String(distNum) ? distNum : null
                return (
                  <div key={`${r}-${c}`} className={cls.join(' ')}>
                    {label}
                    {d !== null ? <span className="d">{d}</span> : null}
                  </div>
                )
              }),
            )}
          </div>
        </div>
        <div className="queue-row" id="queueRow">
          <span className="queue-label">队列（队头 → 队尾）</span>
          {!f.queue.length ? (
            <span className="qchip none">空</span>
          ) : (
            f.queue.map((p, idx) => (
              <span key={idx} className={`qchip${idx === 0 ? ' front' : ''}`}>
                {coord(p)}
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
            <i className="sw sw-wall" />墙 #
          </span>
          <span className="lg">
            <i className="sw sw-frontier" />已入队、等待出队
          </span>
          <span className="lg">
            <i className="sw sw-visited" />已出队（数字 = 距离）
          </span>
          <span className="lg">
            <i className="sw sw-current" />当前出队的格子
          </span>
          <span className="lg">
            <i className="sw sw-path" />最短路路径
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
          说明：只能上下左右走，不能走对角线；坐标记作 <code>(行, 列)</code>，从 0 开始。格子第一次被发现时{' '}
          <code>dist = dist[当前] + 1</code>，之后不再更新——队列保证了先到的一定是更短的路径。
        </p>
      </footer>
    </DemoRoot>
  )
}
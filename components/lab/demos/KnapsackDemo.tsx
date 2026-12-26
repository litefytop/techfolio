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

interface Frame {
  action: string
  dp: (number | null)[][]
  i: number | null
  j: number | null
  w: number
  v: number
  skip: number | null
  take: number | null
  val: number | null
  item: number | null
  chosen: number[]
  fromI: number | null
  fromJ: number | null
  nextI: number | null
  nextJ: number | null
  totalW?: number
  totalV?: number
}

const PRESETS = [
  { label: '经典', weights: '2, 3, 4, 5', values: '3, 4, 5, 8', cap: '8' },
  { label: '小容量', weights: '1, 2, 3', values: '1, 3, 5', cap: '4' },
  { label: '全都装得下', weights: '1, 2, 3', values: '2, 5, 9', cap: '10' },
  { label: '容量为 0', weights: '2, 3', values: '5, 7', cap: '0' },
]
const MAX_ITEMS = 5
const MAX_CAP = 12

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`

function buildTrace(weights: number[], values: number[], W: number) {
  const n = weights.length
  const dp: (number | null)[][] = []
  for (let i = 0; i <= n; i++) dp.push(new Array(W + 1).fill(null))
  for (let j = 0; j <= W; j++) dp[0][j] = 0
  const frames: Frame[] = []
  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({
      action,
      dp: dp.map((row) => row.slice()),
      i: null,
      j: null,
      w: 0,
      v: 0,
      skip: null,
      take: null,
      val: null,
      item: null,
      chosen: [],
      fromI: null,
      fromJ: null,
      nextI: null,
      nextJ: null,
      ...extra,
    })
  }
  snap('init')
  for (let i = 1; i <= n; i++) {
    const w = weights[i - 1]
    const v = values[i - 1]
    snap('row-start', { i, w, v })
    for (let j = 0; j <= W; j++) {
      if (j < w) {
        dp[i][j] = dp[i - 1][j]
        snap('copy', { i, j, w, v, val: dp[i][j], fromI: i - 1, fromJ: j })
      } else {
        const skip = dp[i - 1][j]!
        const take = dp[i - 1][j - w]! + v
        if (take > skip) {
          dp[i][j] = take
          snap('take', { i, j, w, v, skip, take, val: take, fromI: i - 1, fromJ: j - w })
        } else {
          dp[i][j] = skip
          snap('skip', { i, j, w, v, skip, take, val: skip, fromI: i - 1, fromJ: j })
        }
      }
    }
  }
  snap('filled', { i: n, j: W, val: dp[n][W] })
  const chosen: number[] = []
  let j = W
  for (let i = n; i >= 1; i--) {
    if (dp[i][j] === dp[i - 1][j]) {
      snap('back-skip', {
        i,
        j,
        w: weights[i - 1],
        v: values[i - 1],
        item: i - 1,
        chosen: chosen.slice(),
        fromI: i - 1,
        fromJ: j,
        nextI: i - 1,
        nextJ: j,
      })
    } else {
      chosen.push(i - 1)
      snap('back-take', {
        i,
        j,
        w: weights[i - 1],
        v: values[i - 1],
        item: i - 1,
        chosen: chosen.slice(),
        fromI: i - 1,
        fromJ: j,
        nextI: i - 1,
        nextJ: j - weights[i - 1],
      })
      j -= weights[i - 1]
    }
  }
  const picked = chosen.slice().sort((a, b) => a - b)
  let totalW = 0
  let totalV = 0
  picked.forEach((idx) => {
    totalW += weights[idx]
    totalV += values[idx]
  })
  snap('done', { chosen: picked, val: dp[n][W], totalW, totalV })
  return { frames, best: dp[n][W], picked, totalW, totalV }
}

function describe(f: Frame, weights: number[], values: number[], W: number): StepInfo {
  const w = weights
  const v = values
  switch (f.action) {
    case 'init':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: '建一张 (n + 1) × (W + 1) 的表，边界全部填 0',
        desc: `${k('dp[i][j]')} = 只考虑前 ${k('i')} 件物品、背包容量为 ${k('j')} 时的最大价值。第 0 行表示「一件物品都不选」，价值一定是 0；第 0 列表示「容量为 0」，什么也装不下，也是 0。`,
        formula: `${k('dp[0][j] = 0')} &nbsp; ${k('dp[i][0] = 0')}`,
      }
    case 'row-start':
      return {
        kind: '开始一行',
        kindCls: 'warn',
        title: `开始填第 ${f.i} 行：考虑物品 ${f.i}（重量 ${f.w}，价值 ${f.v}）`,
        desc: `这一行的每一格 ${k(`dp[${f.i}][j]`)} 都有两种选择：<b>不选</b>物品 ${f.i}，价值就是上一行同列 ${k(`dp[${f.i! - 1}][j]`)}；<b>选</b>它，就要先给它腾出 ${f.w} 的容量，价值是 ${k(`dp[${f.i! - 1}][j − ${f.w}]`)} + ${f.v}。`,
        formula: `dp[${f.i}][j] = max( dp[${f.i! - 1}][j], dp[${f.i! - 1}][j − ${f.w}] + ${f.v} )`,
      }
    case 'copy':
      return {
        kind: '装不下',
        kindCls: 'bad',
        title: `j = ${f.j} < ${f.w}：容量不够，只能不选物品 ${f.i}`,
        desc: `当前容量 ${k(`j = ${f.j}`)} 小于物品 ${f.i} 的重量 ${k(`w = ${f.w}`)}，放不进去。所以直接继承正上方的值：${k(`dp[${f.i}][${f.j}] = dp[${f.i! - 1}][${f.j}] = ${f.val}`)}。`,
        formula: `${k('j < w')} → ${k(`dp[${f.i}][${f.j}]`)} = dp[${f.i! - 1}][${f.j}] = <b>${f.val}</b>`,
      }
    case 'take':
      return {
        kind: '选更优',
        kindCls: 'ok-strong',
        title: `容量 j = ${f.j}：选物品 ${f.i} 更划算（${f.take} > ${f.skip}）`,
        desc: `不选：${k(`dp[${f.i! - 1}][${f.j}] = ${f.skip}`)}；选：${k(`dp[${f.i! - 1}][${f.j} − ${f.w}] + ${f.v} = ${f.take! - f.v} + ${f.v} = ${f.take}`)}。取较大者，所以 ${k(`dp[${f.i}][${f.j}] = ${f.take}`)}。`,
        formula: `${k(`max(${f.skip}, ${f.take! - f.v} + ${f.v})`)} = <b>${f.take}</b> &nbsp;← 选`,
      }
    case 'skip':
      return {
        kind: '不选更优',
        kindCls: 'neutral',
        title: `容量 j = ${f.j}：不选物品 ${f.i} 更好（${f.take} ≤ ${f.skip}）`,
        desc: `不选：${k(`dp[${f.i! - 1}][${f.j}] = ${f.skip}`)}；选：${k(`dp[${f.i! - 1}][${f.j} − ${f.w}] + ${f.v} = ${f.take! - f.v} + ${f.v} = ${f.take}`)}。选它没有更多收益，所以 ${k(`dp[${f.i}][${f.j}] = ${f.skip}`)}，继承正上方的值。`,
        formula: `${k(`max(${f.skip}, ${f.take})`)} = <b>${f.skip}</b> &nbsp;← 不选`,
      }
    case 'filled':
      return {
        kind: '填表完成',
        kindCls: 'warn',
        title: `整张表填完：右下角 dp[${f.i}][${f.j}] = ${f.val} 就是最大价值`,
        desc: `表格最后一行最后一列 ${k(`dp[${w.length}][${W}]`)} 表示「考虑全部 ${w.length} 件物品、容量为 ${W}」时的最大价值，答案是 <b>${f.val}</b>。接下来从这一格往回走，看看具体选了哪些物品。`,
        formula: `${k(`答案 = dp[${w.length}][${W}] = ${f.val}`)}`,
      }
    case 'back-skip':
      return {
        kind: '回溯：没选',
        kindCls: 'neutral',
        title: `dp[${f.i}][${f.j}] = ${f.j! <= W ? f.dp[f.i!][f.j!] : ''} 等于正上方，说明没选物品 ${f.i}`,
        desc: `当前在格子 ${k(`(${f.i}, ${f.j})`)}。它和正上方 ${k(`dp[${f.i! - 1}][${f.j}]`)} 相等，说明这个最优值不是靠选物品 ${f.i} 得到的 → 物品 ${f.i}（重量 ${f.w}，价值 ${f.v}）不选，往<b>上</b>走到 ${k(`(${f.nextI}, ${f.nextJ})`)}。`,
        formula: `${k(`dp[${f.i}][${f.j}] == dp[${f.i! - 1}][${f.j}]`)} → 不选物品 ${f.i}，上移`,
      }
    case 'back-take': {
      const list = f.chosen.map((idx) => `物品 ${idx + 1}`).join('、')
      return {
        kind: '回溯：选中',
        kindCls: 'ok-strong',
        title: `dp[${f.i}][${f.j}] 不等于正上方，说明选了物品 ${f.i}`,
        desc: `当前在格子 ${k(`(${f.i}, ${f.j})`)}。它比正上方 ${k(`dp[${f.i! - 1}][${f.j}]`)} 大，说明选上物品 ${f.i}（重量 ${f.w}，价值 ${f.v}）才得到最优值。记下它（已选：${list}），往<b>左上</b>走到 ${k(`(${f.nextI}, ${f.nextJ})`)}。`,
        formula: `${k(`dp[${f.i}][${f.j}] > dp[${f.i! - 1}][${f.j}]`)} → 选物品 ${f.i}，左上移 (j − ${f.w})`,
      }
    }
    default: {
      const picked = f.chosen.length
        ? f.chosen.map((idx) => `物品 ${idx + 1}（w=${w[idx]}, v=${v[idx]}）`).join('、')
        : '什么都不选'
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: `回溯结束：最大价值 ${f.val}，总重量 ${f.totalW} / ${W}`,
        desc: `选中的物品：${picked}。总重量 <b>${f.totalW}</b> ≤ ${W}，总价值 <b>${f.totalV}</b>，正好等于 ${k(`dp[${w.length}][${W}]`)}。填表耗时 ${k('O(n × W)')}；如果只用一维数组倒序更新，空间可以压到 ${k('O(W)')}。`,
        formula: `${k(`最佳价值 = ${f.totalV}`)} &nbsp; ${k(`总重量 = ${f.totalW} / ${W}`)} &nbsp; ${k('O(n × W)')}`,
      }
    }
  }
}

export default function KnapsackDemo() {
  const [wText, setWText] = useState(PRESETS[0].weights)
  const [vText, setVText] = useState(PRESETS[0].values)
  const [capText, setCapText] = useState(PRESETS[0].cap)
  const [data, setData] = useState({
    weights: [2, 3, 4, 5],
    values: [3, 4, 5, 8],
    W: 8,
  })
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(data.weights, data.values, data.W), [data])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const { weights, values, W } = data
  const n = weights.length

  const apply = (wt = wText, vt = vText, ct = capText) => {
    const parseList = (raw: string) =>
      raw
        .trim()
        .split(/[\s,，]+/)
        .filter((x) => x.length)
        .map(Number)
    const errs: string[] = []
    const ws = parseList(wt)
    const vs = parseList(vt)
    const capRaw = ct.trim()
    const cap = Number(capRaw)
    if (!ws.length) errs.push('重量列表不能为空')
    if (!vs.length) errs.push('价值列表不能为空')
    if (ws.length > MAX_ITEMS) errs.push(`最多 ${MAX_ITEMS} 件物品（当前 ${ws.length} 件）`)
    if (vs.length > MAX_ITEMS) errs.push(`最多 ${MAX_ITEMS} 件物品（当前 ${vs.length} 件）`)
    if (ws.length !== vs.length && ws.length && vs.length)
      errs.push(`重量（${ws.length} 个）和价值（${vs.length} 个）数量必须一致`)
    if (ws.some((x) => !Number.isInteger(x) || x < 1 || x > MAX_CAP)) errs.push(`每件物品的重量要是 1–${MAX_CAP} 的整数`)
    if (vs.some((x) => !Number.isFinite(x) || x < 0)) errs.push('价值要是非负数字')
    if (!capRaw.length || !Number.isInteger(cap) || cap < 0 || cap > MAX_CAP) errs.push(`背包容量要是 0–${MAX_CAP} 的整数`)
    if (errs.length) {
      setError(`${errs.join('；')}。`)
      return
    }
    setError('')
    setData({ weights: ws, values: vs, W: cap })
    setRunId((x) => x + 1)
  }

  const info = describe(f, weights, values, W)
  const stats: { text: string; value: string | number; cls?: string }[] = [
    { text: '物品数 n', value: weights.length },
    { text: '容量 W', value: W },
    { text: '当前格子', value: f.i == null ? '—' : `(${f.i}, ${f.j})`, cls: 'is-brand' },
  ]
  if (f.action === 'take') stats.push({ text: '比较', value: `不选 ${f.skip} vs 选 ${f.take}`, cls: 'is-green' })
  if (f.action === 'skip') stats.push({ text: '比较', value: `不选 ${f.skip} vs 选 ${f.take}`, cls: 'is-amber' })
  if (f.action === 'copy') stats.push({ text: '容量不足', value: `j=${f.j} < w=${f.w}`, cls: 'is-amber' })
  if (f.action === 'back-take' || f.action === 'back-skip')
    stats.push({
      text: '已选中',
      value: f.chosen.length ? f.chosen.map((idx) => `物品${idx + 1}`).join(' ') : '暂无',
      cls: 'is-green',
    })
  if (f.action === 'done') stats.push({ text: '最大价值', value: f.val ?? '', cls: 'is-green' })

  const gridCols = `148px repeat(${W + 1}, minmax(40px, 1fr))`

  return (
    <DemoRoot id="knapsack">
      <LabHero
        badge="动态规划 · 算法可视化"
        title="0-1 背包动态规划可视化"
        sub={
          <>
            每件物品只能选或不选：<code>dp[i][j]</code> 表示只看前 <b>i</b> 件物品、容量为 <b>j</b> 时的最大价值，填表时在「不选第 i 件」和「选第 i 件」里取较大者。
          </>
        }
        pills={['二维 DP 表', 'dp[i][j] = max(dp[i-1][j], dp[i-1][j-w] + v)', '时间 O(n × W)', '可滚动数组优化到 O(W)']}
      />

      <section className="card input-card">
        {[
          { id: 'wInput', label: '物品重量 weights（逗号分隔，1–5 件）', ph: '例如 2, 3, 4, 5', val: wText, set: setWText },
          { id: 'vInput', label: '物品价值 values（与重量一一对应）', ph: '例如 3, 4, 5, 8', val: vText, set: setVText },
          { id: 'capInput', label: '背包容量 W', ph: '例如 8', val: capText, set: setCapText },
        ].map((field) => (
          <div className="field" key={field.id}>
            <label htmlFor={field.id}>{field.label}</label>
            <input
              id={field.id}
              type="text"
              spellCheck={false}
              autoComplete="off"
              placeholder={field.ph}
              value={field.val}
              onChange={(e) => field.set(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  apply()
                }
              }}
            />
          </div>
        ))}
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
            presets={PRESETS.map((p) => ({ label: p.label, title: `weights [${p.weights}] / values [${p.values}] / W = ${p.cap}` }))}
            active={(idx) => PRESETS[idx].weights === wText.trim() && PRESETS[idx].values === vText.trim() && PRESETS[idx].cap === capText.trim()}
            onPick={(idx) => {
              const p = PRESETS[idx]
              setWText(p.weights)
              setVText(p.values)
              setCapText(p.cap)
              apply(p.weights, p.values, p.cap)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="items-row" id="itemsRow">
          <span className="items-label">物品列表（重量, 价值）</span>
          {weights.map((_, i) => {
            const cls = ['ichip']
            if (f.action === 'done' && f.chosen.includes(i)) cls.push('is-chosen')
            else if (f.action === 'done') cls.push('is-skip')
            else if (f.action === 'back-take' && i === f.item) cls.push('is-chosen')
            else if (f.action === 'back-skip' && i === f.item) cls.push('is-skip')
            else if ((f.action === 'row-start' || f.action === 'take' || f.action === 'skip' || f.action === 'copy') && i === f.i! - 1)
              cls.push('is-cur')
            return (
              <span key={i} className={cls.join(' ')}>
                物品 {i + 1} <b>w={weights[i]}, v={values[i]}</b>
              </span>
            )
          })}
        </div>
        <div className="table-wrap" id="tableWrap">
          <div className="dp-table" id="dpTable" style={{ gridTemplateColumns: gridCols }}>
            <div className="dh" />
            {Array.from({ length: W + 1 }, (_, j) => (
              <div key={`h-${j}`} className="dh">
                j={j}
              </div>
            ))}
            {Array.from({ length: n + 1 }, (_, i) => {
              let headCls = 'drow-head'
              if (f.action === 'done' && i >= 1 && f.chosen.includes(i - 1)) headCls += ' is-chosen'
              else if ((f.action === 'row-start' || f.action === 'take' || f.action === 'skip' || f.action === 'copy') && i === f.i)
                headCls += ' is-cur'
              else if ((f.action === 'back-take' || f.action === 'back-skip') && i === f.i) headCls += ' is-cur'
              return (
                <div key={`row-${i}`} style={{ display: 'contents' }}>
                  {i === 0 ? (
                    <div className="drow-head">
                      <b>i=0</b> 没有物品
                    </div>
                  ) : (
                    <div className={headCls}>
                      <b>物品 {i}</b> w={weights[i - 1]} v={values[i - 1]}
                    </div>
                  )}
                  {Array.from({ length: W + 1 }, (_, j) => {
                    const val = f.dp[i][j]
                    let cls = 'dc'
                    let mark = ''
                    if (val == null) cls += ' unfilled'
                    if (i === 0 || j === 0) cls += ' base'
                    if (f.action === 'copy' && i === f.i && j === f.j) {
                      cls += ' cur'
                      mark = '↑'
                    } else if (f.action === 'take' && i === f.i && j === f.j) {
                      cls += ' cur-take'
                      mark = '↖'
                    } else if (f.action === 'skip' && i === f.i && j === f.j) {
                      cls += ' cur-skip'
                      mark = '↑'
                    } else if (
                      (f.action === 'take' || f.action === 'skip' || f.action === 'copy') &&
                      i === f.fromI &&
                      j === f.fromJ
                    ) {
                      if (f.action === 'copy' || f.action === 'skip') cls += ' src-skip'
                      else cls += ' src-take'
                    } else if ((f.action === 'back-take' || f.action === 'back-skip') && i === f.i && j === f.j) {
                      cls += ' back-cur'
                    } else if ((f.action === 'back-take' || f.action === 'back-skip') && i === f.nextI && j === f.nextJ) {
                      cls += ' back-next'
                    } else if ((f.action === 'filled' || f.action === 'done') && i === n && j === W) {
                      cls += ' answer'
                    } else if ((f.action === 'back-take' || f.action === 'back-skip') && j === W && i === n) {
                      cls += ' back-next'
                    }
                    return (
                      <div key={`${i}-${j}`} className={cls}>
                        {val == null ? '·' : val}
                        {mark ? <span className="mark">{mark}</span> : null}
                      </div>
                    )
                  })}
                </div>
              )
            })}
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
            <i className="sw sw-base" />边界：没有物品 / 容量 0
          </span>
          <span className="lg">
            <i className="sw sw-skip-src" />不选：来自正上方 dp[i-1][j]
          </span>
          <span className="lg">
            <i className="sw sw-take-src" />选：来自左上方 dp[i-1][j-w] + v
          </span>
          <span className="lg">
            <i className="sw sw-take" />本格选择「选」
          </span>
          <span className="lg">
            <i className="sw sw-skip" />本格选择「不选」
          </span>
          <span className="lg">
            <i className="sw sw-answer" />最终答案 dp[n][W]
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
          说明：<code>dp</code> 表第 0 行（没有物品）和第 0 列（容量为 0）都是 0；重量、价值、容量按整数演示，容量范围 0–12，方便一屏看清整张表。
        </p>
      </footer>
    </DemoRoot>
  )
}
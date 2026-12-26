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

interface Range {
  lo: number
  hi: number
}

interface Frame {
  action: string
  arr: number[]
  sorted: boolean[]
  pending: Range[]
  swaps: number
  compares: number
  lo: number | null
  hi: number | null
  pivot: number | null
  i: number | null
  j: number | null
  si?: number
  sj?: number
}

const PRESETS = [
  { label: '经典示例', arr: '5, 2, 9, 1, 7, 3' },
  { label: '逆序', arr: '8, 7, 6, 5, 4, 3, 2, 1' },
  { label: '已排序', arr: '1, 2, 3, 4, 5, 6, 7' },
  { label: '含重复', arr: '4, 2, 4, 1, 4, 3, 2' },
  { label: '较长数组', arr: '12, 4, 17, 9, 3, 21, 8, 15, 6, 19' },
]
const MAX_N = 14

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const rangesText = (list: Range[]) => (!list.length ? '空' : list.map((r) => `[${r.lo}, ${r.hi}]`).join('  '))

function buildTrace(input: number[]) {
  const a = input.slice()
  const n = a.length
  const sorted = new Array(n).fill(false)
  const pending: Range[] = [{ lo: 0, hi: n - 1 }]
  const frames: Frame[] = []
  let swaps = 0
  let compares = 0

  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({
      action,
      arr: a.slice(),
      sorted: sorted.slice(),
      pending: pending.map((r) => ({ ...r })),
      swaps,
      compares,
      lo: null,
      hi: null,
      pivot: null,
      i: null,
      j: null,
      ...extra,
    })
  }
  const swap = (x: number, y: number) => {
    const t = a[x]
    a[x] = a[y]
    a[y] = t
    swaps++
  }

  snap('init')
  while (pending.length) {
    const cur = pending.pop()!
    const lo = cur.lo
    const hi = cur.hi
    if (lo > hi) continue
    if (lo === hi) {
      sorted[lo] = true
      snap('single', { lo, hi })
      continue
    }
    const pivot = a[hi]
    let i = lo
    snap('pick-pivot', { lo, hi, pivot: hi, i: lo, j: lo })
    for (let j = lo; j < hi; j++) {
      compares++
      if (a[j] < pivot) {
        if (i === j) snap('compare-same', { lo, hi, pivot: hi, i, j })
        else {
          snap('compare-swap', { lo, hi, pivot: hi, i, j })
          swap(i, j)
          snap('swapped', { lo, hi, pivot: hi, i, j, si: i, sj: j })
        }
        i++
      } else {
        snap('compare-skip', { lo, hi, pivot: hi, i, j })
      }
    }
    snap('place-pivot', { lo, hi, pivot: hi, i, j: null })
    if (i !== hi) swap(i, hi)
    sorted[i] = true
    snap('pivot-placed', { lo, hi, pivot: i, i, j: null })
    if (hi > i) pending.push({ lo: i + 1, hi })
    if (i - 1 > lo) pending.push({ lo, hi: i - 1 })
    snap('range-done', { lo, hi, pivot: i, i, j: null })
  }
  snap('done', { sorted: new Array(n).fill(true) })
  return { frames, sorted: a.slice(), swaps, compares }
}

function describe(f: Frame): StepInfo {
  const a = f.arr
  switch (f.action) {
    case 'init':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: '初始化：整个数组作为一个待处理区间',
        desc: `把 ${k(`[${f.pending[0].lo}, ${f.pending[0].hi}]`)} 放进待处理栈。每次取出一个区间，选一个基准把区间分成「小于基准」和「大于等于基准」两部分。`,
        formula: `待处理：${k(rangesText(f.pending))}`,
      }
    case 'single':
      return {
        kind: '归位',
        kindCls: 'ok',
        title: '区间只剩一个元素：它已经在最终位置',
        desc: `${k(`lo = hi = ${f.lo}`)}，单个元素天然有序，直接标记为已归位（绿色），不需要再分区。`,
        formula: `${k(`[${f.lo}, ${f.hi}]`)} 只剩 1 个元素 → <b>已归位</b>`,
      }
    case 'pick-pivot':
      return {
        kind: '选基准',
        kindCls: 'warn',
        title: `处理区间 [${f.lo}, ${f.hi}]：选最右元素为基准`,
        desc: `先令 ${k(`i = lo = ${f.i}`)}，它表示「小于基准的区域」的下一个空位；${k('j = lo')} 从左向右扫描。基准 ${k(`pivot = a[${f.pivot}] = ${a[f.pivot!]}`)}。`,
        formula: `${k(`pivot = a[${f.pivot}] = ${tok(a[f.pivot!], 'j')}`)} &nbsp; ${k(`i = j = ${f.lo}`)}`,
      }
    case 'compare-same':
      return {
        kind: '比较',
        kindCls: 'ok',
        title: 'a[j] < pivot 且 i = j：留在原地',
        desc: `${k(`a[${f.j}]`)} = ${tok(a[f.j!], 'match')} 小于基准 ${tok(a[f.pivot!], 'j')}，它本来就在小值区的末尾，不用交换。然后 ${k('i++')}、${k('j++')}。`,
        formula: `${k(`a[${f.j}] = ${a[f.j!]} < ${a[f.pivot!]}`)} &nbsp;→&nbsp; ${k('i')}: ${f.i} → ${f.i! + 1}，${k('j++')}`,
      }
    case 'compare-swap':
      return {
        kind: '比较',
        kindCls: 'ok',
        title: 'a[j] < pivot 且 i ≠ j：交换 a[i] 和 a[j]',
        desc: `${k(`a[${f.j}]`)} = ${tok(a[f.j!], 'match')} 小于基准 ${tok(a[f.pivot!], 'j')}，但它在大值区里。把 ${k(`a[${f.i}] = ${a[f.i!]}`)} 换到位置 ${f.j}，把 ${k(a[f.j!])} 换到小值区末尾 ${f.i}，然后 ${k('i++')}。`,
        formula: `${k(`swap(a[${f.i}], a[${f.j}])`)} &nbsp;→&nbsp; ${k('i')}: ${f.i} → ${f.i! + 1}，${k('j++')}`,
      }
    case 'swapped':
      return {
        kind: '交换',
        kindCls: 'ok',
        title: '交换完成：小值区扩大一格',
        desc: `位置 ${f.si} 与 ${f.sj} 的值已经互换，${k(`a[${f.si}] = ${a[f.si!]}`)} 归入小值区；${k('i')} 前进到 ${f.i! + 1}，${k('j')} 继续向右扫描。`,
        formula: `交换后：${k(`a[${f.si}] = ${a[f.si!]}`)} &nbsp; ${k(`a[${f.sj}] = ${a[f.sj!]}`)} &nbsp; ${k(`i = ${f.i! + 1}`)}`,
      }
    case 'compare-skip':
      return {
        kind: '比较',
        kindCls: 'bad',
        title: 'a[j] ≥ pivot：不交换，j 继续右移',
        desc: `${k(`a[${f.j}]`)} = ${tok(a[f.j!], 'bad')} 不小于基准 ${tok(a[f.pivot!], 'j')}，它应该留在右半区。${k('i')} 不动，${k('j')} 前进到 ${f.j! + 1}。`,
        formula: `${k(`a[${f.j}] = ${a[f.j!]} ≥ ${a[f.pivot!]}`)} &nbsp;→&nbsp; ${k(`i = ${f.i}`)} 不动，${k('j++')}`,
      }
    case 'place-pivot':
      return {
        kind: '基准归位',
        kindCls: 'warn',
        title: '扫描结束：把基准换到 i 位置',
        desc: `扫描到 ${k('hi')} 之前停下，此时 ${k(`[${f.lo}, ${f.i} − 1]`)} 全都小于基准。把基准 ${tok(a[f.pivot!], 'j')} 与 ${k(`a[${f.i}] = ${a[f.i!]}`)} 交换，基准就落到了分界点 ${f.i}。`,
        formula: `${k(`swap(a[${f.i}], a[${f.pivot}])`)} &nbsp;→&nbsp; 基准归位到下标 <b>${f.i}</b>`,
      }
    case 'pivot-placed':
      return {
        kind: '归位',
        kindCls: 'ok-strong',
        title: `基准归位：左边都 < ${a[f.pivot!]}，右边都 ≥ ${a[f.pivot!]}`,
        desc: `下标 ${f.i} 上的 ${tok(a[f.pivot!], 'match')} 已经在最终位置（之后不会再移动）。左子区间 ${k(`[${f.lo}, ${f.i! - 1}]`)} 和右子区间 ${k(`[${f.i! + 1}, ${f.hi}]`)} 还需要继续排序。`,
        formula: `基准 ${tok(a[f.pivot!], 'match')} 归位于下标 <b>${f.i}</b>`,
      }
    case 'range-done':
      return {
        kind: '入栈',
        kindCls: 'neutral',
        title: '子区间入栈，准备处理下一个区间',
        desc: `如果左子区间 ${k(`[${f.lo}, ${f.i! - 1}]`)} 和右子区间 ${k(`[${f.i! + 1}, ${f.hi}]`)} 非空，就压入待处理栈。接下来处理栈顶区间：${k(rangesText(f.pending))}。`,
        formula: `待处理：${k(rangesText(f.pending))}`,
      }
    default:
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: '排序完成！数组已经升序排列',
        desc: `所有区间都处理完毕，数组变成 ${k(`[${a.join(', ')}]`)}。本次演示共比较 <b>${f.compares}</b> 次、交换 <b>${f.swaps}</b> 次；平均复杂度 ${k('O(n log n)')}，最坏（每次基准都取到极值）${k('O(n²)')}。`,
        formula: `${k(`[${a.join(', ')}]`)} &nbsp; ${k(`比较 ${f.compares} · 交换 ${f.swaps}`)}`,
      }
  }
}

function parseArray(text: string): { ok: true; nums: number[] } | { ok: false; error: string } {
  const parts = text.trim().split(/[\s,，]+/).filter((x) => x.length)
  const errs: string[] = []
  if (!parts.length) errs.push('数组不能为空')
  if (parts.length > MAX_N) errs.push(`数组最多 ${MAX_N} 个数（当前 ${parts.length} 个）`)
  let nums: number[] = []
  if (parts.length) {
    const parsed = parts.map(Number)
    if (parsed.some((x) => !Number.isFinite(x))) errs.push('数组里只能填数字')
    else nums = parsed.map((x) => Math.round(x * 100) / 100)
    if (nums.some((x) => Math.abs(x) > 999)) errs.push('数值请控制在 −999 ~ 999 之间')
  }
  if (errs.length) return { ok: false, error: `${errs.join('；')}。` }
  return { ok: true, nums }
}

export default function QuickSortDemo() {
  const [input, setInput] = useState(PRESETS[0].arr)
  const [nums, setNums] = useState(PRESETS[0].arr.split(', ').map(Number))
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(nums), [nums])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const maxVal = useMemo(() => Math.max(1, ...nums.map(Math.abs)), [nums])
  const { ref: wrapRef, cell } = useFitCell(Math.max(1, nums.length), {
    min: 28,
    max: 54,
    gap: 6,
    padding: 36,
    reserve: 88,
  })

  const apply = (text = input) => {
    const parsed = parseArray(text)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setError('')
    setNums(parsed.nums)
    setRunId((x) => x + 1)
  }

  const info = describe(f)
  const tags: { idx: number; cls: string; text: string }[] = []
  if (f.i != null) tags.push({ idx: f.i, cls: 'i', text: 'i' })
  if (f.j != null) tags.push({ idx: f.j, cls: 'j', text: 'j' })
  if (f.pivot != null && f.action !== 'pivot-placed' && f.action !== 'range-done' && f.action !== 'place-pivot')
    tags.push({ idx: f.pivot, cls: 'pivot', text: 'pivot' })
  if (f.action === 'place-pivot' && f.pivot != null) tags.push({ idx: f.pivot, cls: 'pivot', text: 'pivot' })
  const byIdx: Record<number, typeof tags> = {}
  let maxLane = 1
  for (const t of tags) {
    ;(byIdx[t.idx] ||= []).push(t)
    maxLane = Math.max(maxLane, byIdx[t.idx].length)
  }

  const stats: { text: string; value: string | number; cls?: string }[] = []
  if (f.lo != null && f.hi != null && f.action !== 'done')
    stats.push({ text: '当前区间', value: `[${f.lo}, ${f.hi}]`, cls: 'is-brand' })
  if (f.pivot != null && f.action !== 'done')
    stats.push({ text: 'pivot', value: `${f.arr[f.pivot]} @${f.pivot}`, cls: 'is-amber' })
  stats.push({ text: '比较', value: f.compares })
  stats.push({ text: '交换', value: f.swaps })
  stats.push({ text: '待处理', value: f.pending.length ? rangesText(f.pending) : '空' })

  return (
    <DemoRoot id="quick-sort">
      <LabHero
        badge="排序算法 · 算法可视化"
        title="快速排序可视化"
        sub={
          <>
            选区间最右边的元素当<b>基准 pivot</b>，用「填坑 / 小的放左边」的方式把区间分成两半，基准归位后左右子区间递归处理。
          </>
        }
        pills={['Lomuto 分区', '基准归位后不再移动', '平均 O(n log n) · 最坏 O(n²)', '原地排序']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="arrInput">数组 nums（逗号或空格分隔，最多 14 个数）</label>
          <input
            id="arrInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 5, 2, 9, 1, 7, 3"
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
            presets={PRESETS.map((p) => ({ label: p.label, title: p.arr }))}
            active={(idx) => PRESETS[idx].arr === input.trim()}
            onPick={(idx) => {
              setInput(PRESETS[idx].arr)
              apply(PRESETS[idx].arr)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="stage-wrap" id="stageWrap" ref={wrapRef}>
          <div className="stage" id="stage" style={{ '--cell': `${cell}px`, '--gap': '6px' } as CSSProperties}>
            <div className="row ptr-row" id="rowPtr">
              <div className="row-label" />
              <div className="row-body" id="rowPtrBody" style={{ height: 30 + (maxLane - 1) * 24 }}>
                {f.arr.map((_, i) => (
                  <div key={i} className="ptr-cell" style={{ height: 30 + (maxLane - 1) * 24 }}>
                    {(byIdx[i] || []).map((t, lane) => (
                      <span key={t.text} className={`ptr ptr-${t.cls}`} style={{ bottom: 2 + lane * 24 }}>
                        {t.text}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="row cells-row">
              <div className="row-label">
                <span className="lab-main">数组 nums</span>
                <span className="lab-sub">柱高 ∝ 数值</span>
              </div>
              <div className="row-body" id="rowCells">
                {f.arr.map((val, idx) => {
                  let cls = 'cell'
                  const inRange = f.lo != null && f.hi != null && idx >= f.lo && idx <= f.hi
                  if (f.action === 'done' || f.sorted[idx]) cls += ' sorted'
                  else if (f.action === 'single' && idx === f.lo) cls += ' sorted'
                  else if (
                    f.pivot === idx &&
                    (f.action === 'compare-swap' || f.action === 'compare-skip' || f.action === 'compare-same' || f.action === 'pick-pivot' || f.action === 'place-pivot')
                  )
                    cls += ' pivot'
                  else if (f.action === 'compare-swap' && idx === f.j) cls += ' compare-swap j-cell'
                  else if (f.action === 'swapped' && (idx === f.si || idx === f.sj)) cls += ' just-swap'
                  else if (f.action === 'compare-skip' && idx === f.j) cls += ' compare-skip j-cell'
                  else if (f.action === 'compare-same' && idx === f.j) cls += ' j-cell in'
                  else if (inRange) cls += ' in'
                  else cls += ' wait'
                  const h = Math.max(8, Math.round((Math.abs(val) / maxVal) * 100))
                  return (
                    <div key={idx} className={cls} style={{ '--h': h } as CSSProperties}>
                      <span className="ci">{idx}</span>
                      <span className="val">{val}</span>
                      <span className="bar" />
                    </div>
                  )
                })}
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
            <i className="sw sw-in" />当前区间
          </span>
          <span className="lg">
            <i className="sw sw-pivot" />基准 pivot
          </span>
          <span className="lg">
            <i className="sw sw-sorted" />已归位
          </span>
          <span className="lg">
            <i className="sw sw-wait" />待处理
          </span>
          <span className="lg">
            <i className="sw sw-i" />指针 i（小值区末尾）
          </span>
          <span className="lg">
            <i className="sw sw-j" />指针 j（扫描）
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
          说明：这里演示的是 <code>pivot = a[hi]</code> 的 Lomuto 分区；<code>i</code> 指向「小于基准区域的末尾 + 1」，<code>j</code>{' '}
          从左到右扫描，遇到 <code>a[j] &lt; pivot</code> 就交换到 <code>i</code> 处。
        </p>
      </footer>
    </DemoRoot>
  )
}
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
  buf: (number | null)[]
  done: boolean[]
  stack: Range[]
  compares: number
  writes: number
  lo: number | null
  hi: number | null
  mid: number | null
  i: number | null
  j: number | null
  k: number | null
  from?: number
  moved?: number
  other?: number
}

const PRESETS = [
  { label: '经典示例', arr: '5, 2, 9, 1, 7, 3' },
  { label: '逆序', arr: '7, 6, 5, 4, 3, 2, 1' },
  { label: '已排序', arr: '1, 2, 3, 4, 5, 6' },
  { label: '含重复', arr: '4, 2, 4, 1, 3, 2, 4' },
  { label: '奇数个', arr: '38, 27, 43, 3, 9, 82, 10' },
]
const MAX_N = 16

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const stackText = (list: Range[]) => list.map((r) => `[${r.lo}, ${r.hi}]`).join(' → ')

function buildTrace(input: number[]) {
  const a = input.slice()
  const n = a.length
  const buf: (number | null)[] = new Array(n).fill(null)
  const frames: Frame[] = []
  const stack: Range[] = []
  const done = new Array(n).fill(false)
  let compares = 0
  let writes = 0

  const snap = (action: string, extra?: Partial<Frame>) => {
    frames.push({
      action,
      arr: a.slice(),
      buf: buf.slice(),
      done: done.slice(),
      stack: stack.map((r) => ({ ...r })),
      compares,
      writes,
      lo: null,
      hi: null,
      mid: null,
      i: null,
      j: null,
      k: null,
      ...extra,
    })
  }

  function ms(lo: number, hi: number) {
    stack.push({ lo, hi })
    if (lo === hi) {
      done[lo] = true
      snap('base', { lo, hi })
      stack.pop()
      return
    }
    const mid = (lo + hi) >> 1
    snap('split', { lo, hi, mid })
    ms(lo, mid)
    ms(mid + 1, hi)

    let i = lo
    let j = mid + 1
    let k = lo
    for (let x = lo; x <= hi; x++) buf[x] = null
    snap('merge-start', { lo, hi, mid, i, j, k })

    while (i <= mid && j <= hi) {
      compares++
      if (a[i] <= a[j]) {
        buf[k] = a[i]
        writes++
        snap('pick-left', { lo, hi, mid, i, j, k, from: i, moved: a[i], other: a[j] })
        i++
        k++
      } else {
        buf[k] = a[j]
        writes++
        snap('pick-right', { lo, hi, mid, i, j, k, from: j, moved: a[j], other: a[i] })
        j++
        k++
      }
    }
    while (i <= mid) {
      buf[k] = a[i]
      writes++
      snap('copy-left', { lo, hi, mid, i, j, k, from: i, moved: a[i] })
      i++
      k++
    }
    while (j <= hi) {
      buf[k] = a[j]
      writes++
      snap('copy-right', { lo, hi, mid, i, j, k, from: j, moved: a[j] })
      j++
      k++
    }
    snap('merge-done', { lo, hi, mid })
    for (let x = lo; x <= hi; x++) {
      a[x] = buf[x]!
      done[x] = true
    }
    snap('merged', { lo, hi, mid })
    stack.pop()
  }

  if (n > 0) ms(0, n - 1)
  snap('done', { done: new Array(n).fill(true) })
  return { frames, sorted: a.slice(), compares, writes }
}

function describe(f: Frame): StepInfo {
  const a = f.arr
  switch (f.action) {
    case 'split':
      return {
        kind: '拆分',
        kindCls: 'neutral',
        title: `拆分区間 [${f.lo}, ${f.hi}] → mid = ${f.mid}`,
        desc: `把 ${k(`[${f.lo}, ${f.hi}]`)} 从中间一分为二：左半 ${k(`[${f.lo}, ${f.mid}]`)}，右半 ${k(`[${f.mid! + 1}, ${f.hi}]`)}。先递归排好左半，再排右半，最后把两个有序段合并。`,
        formula: `${k(`mid = (${f.lo} + ${f.hi}) / 2 = ${f.mid}`)} &nbsp;→&nbsp; ${k(`[${f.lo}, ${f.mid}]`)} + ${k(`[${f.mid! + 1}, ${f.hi}]`)}`,
      }
    case 'base':
      return {
        kind: '递归出口',
        kindCls: 'ok',
        title: `区间 [${f.lo}, ${f.lo}] 只剩一个元素`,
        desc: '单个元素天然有序，直接标记为已有序（绿色），返回上一层参与合并。',
        formula: `${k(`[${f.lo}, ${f.hi}]`)} 长度 1 → 天然有序`,
      }
    case 'merge-start': {
      const left = a.slice(f.lo!, f.mid! + 1).join(', ')
      const right = a.slice(f.mid! + 1, f.hi! + 1).join(', ')
      return {
        kind: '合并',
        kindCls: 'warn',
        title: '合并两个有序段：左右各放一个指针',
        desc: `左半段 ${k(`[${left}]`)} 和右半段 ${k(`[${right}]`)} 都已经有序。令 ${k(`i = ${f.i}`)} 扫左半、${k(`j = ${f.j}`)} 扫右半、${k(`k = ${f.k}`)} 指向辅助数组的写入位置。`,
        formula: `${k(`i = ${f.i}`)} &nbsp; ${k(`j = ${f.j}`)} &nbsp; ${k(`k = ${f.k}`)}`,
      }
    }
    case 'pick-left':
      return {
        kind: '取左',
        kindCls: 'ok',
        title: `a[i] ≤ a[j]：把左边的 ${f.moved} 写入辅助数组`,
        desc: `比较 ${k(`a[${f.i}]`)} = ${tok(a[f.i!], 'match')} 与 ${k(`a[${f.j}]`)} = ${tok(a[f.j!], 'j')}，左边更小（或相等）。取 ${tok(f.moved, 'match')} 写入 ${k(`buf[${f.k}]`)}，然后 ${k('i++')}、${k('k++')}。相等取左边，排序才稳定。`,
        formula: `${k(`a[${f.i}] = ${a[f.i!]} ≤ a[${f.j}] = ${a[f.j!]}`)} &nbsp;→&nbsp; ${k(`buf[${f.k}] = ${f.moved}`)}，${k('i++ k++')}`,
      }
    case 'pick-right':
      return {
        kind: '取右',
        kindCls: 'warn',
        title: `a[i] > a[j]：把右边的 ${f.moved} 写入辅助数组`,
        desc: `比较 ${k(`a[${f.i}]`)} = ${tok(a[f.i!], 'i')} 与 ${k(`a[${f.j}]`)} = ${tok(a[f.j!], 'match')}，右边更小。取 ${tok(f.moved, 'match')} 写入 ${k(`buf[${f.k}]`)}，然后 ${k('j++')}、${k('k++')}。`,
        formula: `${k(`a[${f.i}] = ${a[f.i!]} > a[${f.j}] = ${a[f.j!]}`)} &nbsp;→&nbsp; ${k(`buf[${f.k}] = ${f.moved}`)}，${k('j++ k++')}`,
      }
    case 'copy-left':
      return {
        kind: '收尾',
        kindCls: 'neutral',
        title: '右半段用完：左半段剩余元素直接拷入',
        desc: `右半段的指针已经越界（${k(`j > ${f.hi}`)}），左半段剩下的元素本身有序，直接依次拷到辅助数组：${k(`buf[${f.k}] = a[${f.i}] = ${f.moved}`)}。`,
        formula: `${k('j > hi')} → 拷贝剩余：${k(`buf[${f.k}] = ${f.moved}`)}`,
      }
    case 'copy-right':
      return {
        kind: '收尾',
        kindCls: 'neutral',
        title: '左半段用完：右半段剩余元素直接拷入',
        desc: `左半段的指针已经越界（${k(`i > ${f.mid}`)}），右半段剩下的元素直接依次拷到辅助数组：${k(`buf[${f.k}] = a[${f.j}] = ${f.moved}`)}。`,
        formula: `${k('i > mid')} → 拷贝剩余：${k(`buf[${f.k}] = ${f.moved}`)}`,
      }
    case 'merge-done':
      return {
        kind: '写回',
        kindCls: 'warn',
        title: '辅助数组填满：整段拷回原数组',
        desc: `辅助数组的 ${k(`[${f.lo}, ${f.hi}]`)} 已经有序：${k(`[${f.buf.slice(f.lo!, f.hi! + 1).join(', ')}]`)}。把它整段拷回原数组的同一位置，这一段就排好了。`,
        formula: `${k(`a[${f.lo}..${f.hi}] ← buf[${f.lo}..${f.hi}]`)}`,
      }
    case 'merged':
      return {
        kind: '合并完成',
        kindCls: 'ok',
        title: `区间 [${f.lo}, ${f.hi}] 合并完成，成为新的有序段`,
        desc: `原数组的 ${k(`[${f.lo}, ${f.hi}]`)} 现在是 ${k(`[${a.slice(f.lo!, f.hi! + 1).join(', ')}]`)}，返回上一层继续合并更大的区间。`,
        formula: `${k(`[${f.lo}, ${f.hi}]`)} → ${tok(`[${a.slice(f.lo!, f.hi! + 1).join(', ')}]`, 'match')}`,
      }
    default:
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: '排序完成！数组已经升序排列',
        desc: `所有区间合并完毕，数组变成 ${k(`[${a.join(', ')}]`)}。本次演示共比较 <b>${f.compares}</b> 次、写入辅助数组 <b>${f.writes}</b> 次；每层合并总共 O(n)，一共 log n 层，所以时间复杂度 ${k('O(n log n)')}。`,
        formula: `${k(`[${a.join(', ')}]`)} &nbsp; ${k('O(n log n)')} · ${k(`比较 ${f.compares} 次`)}`,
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

function PtrRow({
  tags,
  n,
  id,
}: {
  tags: { idx: number; cls: string; text: string }[]
  n: number
  id: string
}) {
  const byIdx: Record<number, typeof tags> = {}
  let maxLane = 1
  for (const t of tags) {
    ;(byIdx[t.idx] ||= []).push(t)
    maxLane = Math.max(maxLane, byIdx[t.idx].length)
  }
  const h = 30 + (maxLane - 1) * 24
  return (
    <div className="row-body" id={id} style={{ height: h }}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="ptr-cell" style={{ height: h }}>
          {(byIdx[i] || []).map((t, lane) => (
            <span key={t.text} className={`ptr ptr-${t.cls}`} style={{ bottom: 2 + lane * 24 }}>
              {t.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function MergeSortDemo() {
  const [input, setInput] = useState(PRESETS[0].arr)
  const [nums, setNums] = useState(PRESETS[0].arr.split(', ').map(Number))
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(nums), [nums])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const n = f.arr.length
  const { ref: wrapRef, cell } = useFitCell(Math.max(1, n), {
    min: 26,
    max: 48,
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
  const pointerPhase =
    f.action === 'merge-start' ||
    f.action === 'pick-left' ||
    f.action === 'pick-right' ||
    f.action === 'copy-left' ||
    f.action === 'copy-right'
  const arrTags: { idx: number; cls: string; text: string }[] = []
  if (pointerPhase) {
    if (f.i != null && f.i <= f.mid!) arrTags.push({ idx: f.i, cls: 'i', text: 'i' })
    if (f.j != null && f.j <= f.hi!) arrTags.push({ idx: f.j, cls: 'j', text: 'j' })
  }
  const bufTags: { idx: number; cls: string; text: string }[] = []
  if (f.k != null && (pointerPhase || f.action === 'merge-done'))
    bufTags.push({ idx: Math.min(f.k, n - 1), cls: 'k', text: 'k' })

  const stats: { text: string; value: string | number; cls?: string }[] = []
  if (f.lo != null) stats.push({ text: f.action === 'done' ? '处理' : '当前区间', value: `[${f.lo}, ${f.hi}]`, cls: 'is-brand' })
  if (f.mid != null && f.action !== 'done') stats.push({ text: 'mid', value: f.mid })
  if (f.i != null) stats.push({ text: 'i', value: f.i })
  if (f.j != null) stats.push({ text: 'j', value: f.j })
  if (f.k != null) stats.push({ text: 'k', value: f.k })
  stats.push({ text: '比较', value: f.compares })
  if (f.stack.length) stats.push({ text: '递归栈', value: stackText(f.stack) })

  const inRange = f.lo != null && f.hi != null && f.action !== 'merged' && f.action !== 'done'

  return (
    <DemoRoot id="merge-sort">
      <LabHero
        badge="排序算法 · 算法可视化"
        title="归并排序可视化"
        sub="分治：把区间对半拆到只剩一个元素，再两两合并——合并时用两个指针比大小，把更小的先写入辅助数组，最后整段拷回。"
        pills={['分治：拆 → 合并', '双指针合并两个有序段', '时间 O(n log n)', '空间 O(n) · 稳定']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="arrInput">数组 nums（逗号或空格分隔，最多 16 个数）</label>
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
              <PtrRow tags={arrTags} n={n} id="rowPtrBody" />
            </div>
            <div className="row cells-row">
              <div className="row-label">
                <span className="lab-main">原数组</span>
                <span className="lab-sub">原地合并后写回</span>
              </div>
              <div className="row-body" id="rowArr">
                {f.arr.map((val, idx) => {
                  let cls = 'cell'
                  if (f.done[idx] && !inRange) cls += ' done'
                  else if (f.action === 'done') cls += ' done'
                  else if (inRange && idx >= f.lo! && idx <= f.hi!) {
                    if (idx <= f.mid!) cls += ' left'
                    else cls += ' right'
                    if (f.action === 'pick-left' && idx === f.i) cls = 'cell picked'
                    else if (f.action === 'pick-right' && idx === f.j) cls = 'cell picked'
                    else if ((f.action === 'pick-left' && idx === f.j) || (f.action === 'pick-right' && idx === f.i)) cls += ' cand'
                    else if ((f.action === 'copy-left' && idx === f.i) || (f.action === 'copy-right' && idx === f.j)) cls = 'cell picked'
                    else if (f.action === 'merged') cls = 'cell flash'
                  } else cls += ' wait'
                  return (
                    <div key={idx} className={cls}>
                      <span className="ci">{idx}</span>
                      {val}
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="buf-wrap">
              <div className="row ptr-row" id="rowPtrBuf">
                <div className="row-label" />
                <PtrRow tags={bufTags} n={n} id="rowPtrBufBody" />
              </div>
              <div className="row cells-row">
                <div className="row-label">
                  <span className="lab-main">辅助数组</span>
                  <span className="lab-sub">merge 临时存放</span>
                </div>
                <div className="row-body" id="rowBuf">
                  {f.arr.map((_, idx) => {
                    let cls = 'cell'
                    const v = f.buf[idx]
                    cls += v == null ? ' buf-empty' : ' buf-filled'
                    if (f.action !== 'merge-done' && f.k != null && idx === f.k) cls = 'cell buf-cur'
                    return (
                      <div key={idx} className={cls}>
                        <span className="ci">{idx}</span>
                        {v == null ? '·' : v}
                      </div>
                    )
                  })}
                </div>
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
            <i className="sw sw-left" />左半段 [lo, mid]
          </span>
          <span className="lg">
            <i className="sw sw-right" />右半段 [mid+1, hi]
          </span>
          <span className="lg">
            <i className="sw sw-pick" />本步取出的较小值
          </span>
          <span className="lg">
            <i className="sw sw-buf" />辅助数组已写入
          </span>
          <span className="lg">
            <i className="sw sw-done" />已合并有序段
          </span>
          <span className="lg">
            <i className="sw sw-wait" />尚未处理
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
          说明：采用自顶向下的递归写法 <code>sort(lo, hi)</code>；合并时比较 <code>a[i]</code> 与 <code>a[j]</code>，相等时优先取左边，所以归并排序是<b>稳定</b>的。
        </p>
      </footer>
    </DemoRoot>
  )
}
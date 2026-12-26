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

interface Frame {
  action: string
  prevLo: number
  prevHi: number
  lo: number
  hi: number
  mid: number | null
  cmp: number
  found?: number
}

const PRESETS = [
  { label: '命中', nums: '3, 8, 12, 17, 21, 26, 30, 35, 41, 48, 52, 59, 63, 70, 78, 85, 91, 97, 104, 112', target: '70' },
  { label: '不存在', nums: '3, 8, 12, 17, 21, 26, 30, 35, 41, 48, 52, 59, 63, 70, 78, 85, 91, 97, 104, 112', target: '66' },
  { label: '右边界', nums: '3, 8, 12, 17, 21, 26, 30, 35, 41, 48, 52, 59, 63, 70, 78, 85, 91, 97, 104, 112', target: '112' },
  { label: '单元素', nums: '42', target: '42' },
  { label: '负数', nums: '-40, -33, -25, -18, -10, -4, 0, 3, 9, 15, 22, 28, 31, 40, 55', target: '-25' },
]
const MAX_N = 20

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const rangeText = (l: number, h: number) => (l <= h ? `[${l}, ${h}]` : '空区间')

function buildTrace(nums: number[], target: number) {
  const frames: Frame[] = []
  let lo = 0
  let hi = nums.length - 1
  let cmp = 0
  let found = -1
  frames.push({ action: 'start', prevLo: lo, prevHi: hi, lo, hi, mid: null, cmp: 0 })
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    cmp++
    if (nums[mid] === target) {
      frames.push({ action: 'hit', prevLo: lo, prevHi: hi, lo, hi, mid, cmp })
      found = mid
      break
    }
    if (nums[mid] < target) {
      frames.push({ action: 'less', prevLo: lo, prevHi: hi, lo: mid + 1, hi, mid, cmp })
      lo = mid + 1
    } else {
      frames.push({ action: 'greater', prevLo: lo, prevHi: hi, lo, hi: mid - 1, mid, cmp })
      hi = mid - 1
    }
  }
  frames.push({ action: 'done', prevLo: lo, prevHi: hi, lo, hi, mid: null, cmp, found })
  return { frames, found, cmp }
}

function describe(f: Frame, nums: number[], target: number): StepInfo {
  switch (f.action) {
    case 'start':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: '初始化：候选区间是整个数组',
        desc: `令 ${k('lo = 0')}、${k(`hi = ${f.hi}`)}，候选区间 ${k(`[${f.lo}, ${f.hi}]`)} 包含全部元素。只要 ${k('lo ≤ hi')} 就继续取中点比较。`,
        formula: `${k('lo = 0')} &nbsp; ${k(`hi = ${f.hi}`)} &nbsp; ${k('mid = (lo + hi) / 2')}`,
      }
    case 'hit':
      return {
        kind: '找到',
        kindCls: 'ok-strong',
        title: `命中！nums[${f.mid}] = ${target}`,
        desc: `本轮 ${k(`lo = ${f.prevLo}`)}、${k(`hi = ${f.prevHi}`)}，算出 ${k(`mid = (${f.prevLo} + ${f.prevHi}) / 2 = ${f.mid}`)}。${k(`nums[${f.mid}]`)} = ${tok(nums[f.mid!], 'match')} 正好等于目标 ${tok(target, 'match')}，返回下标 ${f.mid}，总共比较了 ${f.cmp} 次。`,
        formula: `${k(`return ${f.mid}`)} &nbsp;&nbsp; ${k(`比较次数 = ${f.cmp}`)}`,
      }
    case 'less':
      return {
        kind: '排除左半',
        kindCls: 'warn',
        title: 'nums[mid] < target：目标只可能在右边',
        desc: `${k(`mid = ${f.mid}`)}，${k(`nums[${f.mid}]`)} = ${tok(nums[f.mid!], 'j')} 小于目标 ${tok(target, 'i')}。数组升序，所以下标 ${k(`0..${f.mid}`)} 都不可能等于目标（红色部分），令 ${k(`lo = mid + 1 = ${f.lo}`)}，新区间 ${k(rangeText(f.lo, f.hi))}。`,
        formula: `${k('lo')}: ${f.prevLo} → <b>${f.lo}</b> &nbsp;&nbsp; ${k(`hi = ${f.hi}`)} &nbsp;&nbsp; 排除 ${f.mid! - f.prevLo + 1} 个`,
      }
    case 'greater':
      return {
        kind: '排除右半',
        kindCls: 'warn',
        title: 'nums[mid] > target：目标只可能在左边',
        desc: `${k(`mid = ${f.mid}`)}，${k(`nums[${f.mid}]`)} = ${tok(nums[f.mid!], 'j')} 大于目标 ${tok(target, 'i')}。数组升序，所以下标 ${k(`${f.mid}..${f.prevHi}`)} 都不可能等于目标（红色部分），令 ${k(`hi = mid − 1 = ${f.hi}`)}，新区间 ${k(rangeText(f.lo, f.hi))}。`,
        formula: `${k('hi')}: ${f.prevHi} → <b>${f.hi}</b> &nbsp;&nbsp; ${k(`lo = ${f.lo}`)} &nbsp;&nbsp; 排除 ${f.prevHi - f.mid! + 1} 个`,
      }
    default:
      if ((f.found ?? -1) >= 0) {
        return {
          kind: '结束',
          kindCls: 'neutral',
          title: `查找结束：找到目标，下标 ${f.found}`,
          desc: `目标 ${tok(target, 'match')} 位于下标 ${f.found}，共比较 <b>${f.cmp}</b> 次。每轮把候选区间减半，所以最多比较 ⌊log₂ n⌋ + 1 次。`,
          formula: `${k(`return ${f.found}`)} &nbsp;&nbsp; ${k(`比较次数 = ${f.cmp}`)} &nbsp;&nbsp; ${k('O(log n)')}`,
        }
      }
      return {
        kind: '结束',
        kindCls: 'bad',
        title: '候选区间为空：目标不存在',
        desc: `此时 ${k(`lo = ${f.lo}`)}、${k(`hi = ${f.hi}`)}，${k('lo > hi')} 说明区间里已经没有候选元素，数组中不存在 ${tok(target, 'bad')}，返回 −1。共比较 ${f.cmp} 次。`,
        formula: `${k('lo > hi')} → ${k('return -1')} &nbsp;&nbsp; ${k(`比较次数 = ${f.cmp}`)}`,
      }
  }
}

function parseInput(text: string, targetText: string): { ok: true; nums: number[]; target: number } | { ok: false; error: string } {
  const parts = text.trim().split(/[\s,，]+/).filter((x) => x.length)
  const errs: string[] = []
  if (!parts.length) errs.push('数组不能为空')
  if (parts.length > MAX_N) errs.push(`数组最多 ${MAX_N} 个数（当前 ${parts.length} 个）`)
  const nums = parts.map(Number)
  if (nums.some((x) => !Number.isFinite(x))) errs.push('数组里只能填数字')
  const tv = targetText.trim()
  const target = Number(tv)
  if (!tv.length || !Number.isFinite(target)) errs.push('目标值必须是一个数字')
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] < nums[i - 1]) {
      errs.push(`二分查找要求数组升序：nums[${i}] = ${nums[i]} 小于前一个数 ${nums[i - 1]}`)
      break
    }
  }
  if (errs.length) return { ok: false, error: `${errs.join('；')}。` }
  return { ok: true, nums, target }
}

export default function BinarySearchDemo() {
  const [numsText, setNumsText] = useState(PRESETS[0].nums)
  const [targetText, setTargetText] = useState(PRESETS[0].target)
  const [nums, setNums] = useState<number[]>(PRESETS[0].nums.split(/,\s*/).map(Number))
  const [target, setTarget] = useState(Number(PRESETS[0].target))
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(nums, target), [nums, target])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const { ref: wrapRef, cell } = useFitCell(Math.max(1, nums.length), {
    min: 26,
    max: 48,
    gap: (w) => (w < 520 ? 4 : 6),
    padding: 36,
    reserve: 88,
  })
  const gap = 6

  const apply = (nt = numsText, tt = targetText) => {
    const parsed = parseInput(nt, tt)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setError('')
    setNums(parsed.nums)
    setTarget(parsed.target)
    setRunId((x) => x + 1)
  }

  const info = describe(f, nums, target)
  const tags: { idx: number; cls: string; text: string }[] = []
  if (f.action === 'start') tags.push({ idx: f.lo, cls: 'lo', text: 'lo' }, { idx: f.hi, cls: 'hi', text: 'hi' })
  else if (f.action === 'hit')
    tags.push(
      { idx: f.prevLo, cls: 'lo', text: 'lo' },
      { idx: f.mid!, cls: 'mid', text: 'mid' },
      { idx: f.prevHi, cls: 'hi', text: 'hi' },
    )
  else if (f.action === 'less' || f.action === 'greater') {
    if (f.lo <= f.hi) tags.push({ idx: f.lo, cls: 'lo', text: 'lo' }, { idx: f.hi, cls: 'hi', text: 'hi' })
    const midTag = { idx: f.mid!, cls: 'mid', text: 'mid' }
    tags.push(midTag)
    if (f.lo > f.hi) tags.splice(0, tags.length, midTag)
  } else if (f.action === 'done' && (f.found ?? -1) >= 0) {
    tags.push({ idx: f.found!, cls: 'mid', text: '结果' })
  }
  const byIdx: Record<number, typeof tags> = {}
  let maxLane = 1
  for (const t of tags) {
    ;(byIdx[t.idx] ||= []).push(t)
    maxLane = Math.max(maxLane, byIdx[t.idx].length)
  }

  const showEmpty = f.action === 'done' && (f.found ?? -1) < 0
  const loVal = f.action === 'hit' ? f.prevLo : f.lo
  const hiVal = f.action === 'hit' ? f.prevHi : f.hi
  const stats: { label: string; value: string | number; on: boolean }[] = [
    { label: 'lo', value: showEmpty ? f.lo : loVal, on: f.action !== 'done' || (f.found ?? -1) >= 0 },
    { label: 'hi', value: showEmpty ? f.hi : hiVal, on: f.action !== 'done' || (f.found ?? -1) >= 0 },
    { label: 'mid', value: f.mid == null ? '—' : f.mid, on: f.mid != null },
    { label: 'target', value: target, on: true },
    { label: '比较次数', value: f.cmp, on: true },
  ]
  if (f.action === 'done') stats.push({ label: '结果', value: (f.found ?? -1) >= 0 ? `下标 ${f.found}` : '不存在', on: true })

  return (
    <DemoRoot id="binary-search">
      <LabHero
        badge="查找算法 · 算法可视化"
        title="二分查找可视化"
        sub={
          <>
            在<b>有序数组</b>里每次取区间中点 <code>mid</code> 与目标比较，一刀砍掉一半候选，区间里没有候选就停止。
          </>
        }
        pills={['lo / mid / hi 三指针', '每次排除一半', '时间 O(log n)', '空间 O(1)']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="numsInput">有序数组 nums（逗号或空格分隔）</label>
          <input
            id="numsInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 3, 8, 12, 17, 21, 26, 30"
            value={numsText}
            onChange={(e) => setNumsText(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                apply()
              }
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="targetInput">目标值 target</label>
          <input
            id="targetInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 7"
            value={targetText}
            onChange={(e) => setTargetText(e.currentTarget.value)}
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
            presets={PRESETS.map((p) => ({ label: p.label, title: `[${p.nums}]，target = ${p.target}` }))}
            active={(idx) => PRESETS[idx].nums === numsText.trim() && PRESETS[idx].target === targetText.trim()}
            onPick={(idx) => {
              setNumsText(PRESETS[idx].nums)
              setTargetText(PRESETS[idx].target)
              apply(PRESETS[idx].nums, PRESETS[idx].target)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="stage-wrap" id="stageWrap" ref={wrapRef}>
          <div className="stage" id="stage" style={{ '--cell': `${cell}px`, '--gap': `${gap}px` } as CSSProperties}>
            <div className="row ptr-row" id="rowPtr">
              <div className="row-label" />
              <div className="row-body" id="rowPtrBody" style={{ height: 30 + (maxLane - 1) * 24 }}>
                {nums.map((_, i) => (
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
                <span className="lab-sub">升序排列</span>
              </div>
              <div className="row-body" id="rowNums">
                {nums.map((val, i) => {
                  let cls = 'cell'
                  if (f.action === 'start') cls += ' in'
                  else if (f.action === 'hit') {
                    if (i === f.mid) cls += ' found'
                    else if (i >= f.prevLo && i <= f.prevHi) cls += ' in'
                    else cls += ' out'
                  } else if (f.action === 'less' || f.action === 'greater') {
                    if (i === f.mid) cls += ' mid'
                    else if (f.action === 'less' && i >= f.prevLo && i <= f.mid!) cls += ' drop'
                    else if (f.action === 'greater' && i >= f.mid! && i <= f.prevHi) cls += ' drop'
                    else if (i >= f.lo && i <= f.hi) cls += ' in'
                    else cls += ' out'
                  } else if (f.action === 'done') {
                    if ((f.found ?? -1) >= 0 && i === f.found) cls += ' found'
                    else cls += ' out'
                  }
                  return (
                    <div key={i} className={cls}>
                      <span className="ci">{i}</span>
                      {val}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="stats" id="stats">
          {stats.map((it) => (
            <span key={it.label} className={`stat${it.on ? ' is-brand' : ''}`}>
              <span>{it.label}</span>
              <b>{it.value}</b>
            </span>
          ))}
        </div>
        <div className="legend">
          <span className="lg">
            <i className="sw sw-in" />候选区间 [lo, hi]
          </span>
          <span className="lg">
            <i className="sw sw-mid" />中点 mid
          </span>
          <span className="lg">
            <i className="sw sw-drop" />本步被排除
          </span>
          <span className="lg">
            <i className="sw sw-found" />找到目标
          </span>
          <span className="lg">
            <i className="sw sw-out" />已排除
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
          说明：下标从 0 开始，<code>mid = lo + (hi − lo) / 2</code> 向下取整；循环条件写 <code>lo ≤ hi</code>，每轮至少排除{' '}
          <code>mid</code> 本身，区间为空时结束。
        </p>
      </footer>
    </DemoRoot>
  )
}
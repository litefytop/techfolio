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
  l: number
  r: number
  c?: string
  dupIdx?: number | null
  removed?: string
  removedIdx?: number
  len?: number
  max: number
  newMax?: boolean
  win: string[]
  best?: string
  bestL?: number
  bestR?: number
}

const PRESETS = [
  { label: '经典 abcabcbb', s: 'abcabcbb' },
  { label: '全相同 bbbbb', s: 'bbbbb' },
  { label: 'pwwkew', s: 'pwwkew' },
  { label: '全不同', s: 'abcdef' },
  { label: 'abba', s: 'abba' },
]
const MAX_N = 28

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const k = (s: unknown) => `<code>${esc(s)}</code>`
const tok = (s: unknown, cls: string) => `<span class="tok tok-${cls}">${esc(s)}</span>`
const glyph = (c: string) => (c === ' ' ? '␣' : c)

function buildTrace(s: string[]) {
  const n = s.length
  const frames: Frame[] = []
  const pos: Record<string, number> = {}
  let l = 0
  let max = 0
  let maxL = 0
  let maxR = -1
  let curR = -1
  const winChars = () => {
    const out: string[] = []
    for (let x = l; x <= curR; x++) if (!out.includes(s[x])) out.push(s[x])
    return out
  }
  frames.push({ action: 'init', l: 0, r: -1, win: [], max: 0 })
  for (let r = 0; r < n; r++) {
    const c = s[r]
    curR = r - 1
    if (pos[c] !== undefined) {
      frames.push({ action: 'dup', l, r, c, dupIdx: pos[c], win: winChars(), max })
      while (l <= pos[c]) {
        const old = l
        const removed = s[old]
        delete pos[removed]
        l++
        curR = r - 1
        frames.push({ action: 'shrink', l, r, c, removed, removedIdx: old, dupIdx: null, win: winChars(), max })
      }
    }
    pos[c] = r
    curR = r
    const len = r - l + 1
    let newMax = false
    if (len > max) {
      max = len
      newMax = true
      maxL = l
      maxR = r
    }
    frames.push({ action: 'expand', l, r, c, len, max, newMax, win: winChars() })
  }
  const best = max > 0 ? s.slice(maxL, maxR + 1).join('') : ''
  frames.push({ action: 'done', l, r: n - 1, max, best, bestL: maxL, bestR: maxR, win: winChars() })
  return { frames, max, best }
}

function describe(f: Frame, s: string[]): StepInfo {
  switch (f.action) {
    case 'init':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: '初始化：空窗口，左指针 l = 0',
        desc: `窗口用闭区间 ${k('[l, r]')} 表示，初始时 ${k('l = 0')}、窗口为空。用一个哈希表记录「窗口内每个字符所在的下标」，右指针 ${k('r')} 从 0 开始逐个向右扩张。`,
        formula: `${k('l = 0')} &nbsp; ${k('r = -1（空窗口）')} &nbsp; ${k('max = 0')}`,
      }
    case 'dup':
      return {
        kind: '遇到重复',
        kindCls: 'bad',
        title: `s[${f.r}] = ${glyph(f.c!)} 已经在窗口里（下标 ${f.dupIdx}）`,
        desc: `右指针扫到 ${tok(glyph(f.c!), 'bad')}，但窗口 ${k(`[${f.l}, ${f.r - 1}]`)} 里下标 ${f.dupIdx} 已经有一个 ${tok(glyph(s[f.dupIdx!]), 'j')}。窗口不能直接扩大，要把左指针 ${k('l')} 右移，直到旧的 ${glyph(f.c!)} 被移出窗口。`,
        formula: `${k(`pos["${f.c}"] = ${f.dupIdx}`)} ≥ ${k(`l = ${f.l}`)} → 先收缩窗口`,
      }
    case 'shrink':
      return {
        kind: '收缩窗口',
        kindCls: 'warn',
        title: `l 右移：把 ${glyph(f.removed!)}（下标 ${f.removedIdx}）移出窗口`,
        desc: `从哈希表里删掉 ${tok(glyph(f.removed!), 'bad')}，左指针 ${k('l')} 从 ${f.removedIdx} 移到 ${f.l}，窗口变成 ${k(`[${f.l}, ${f.r - 1}]`)}。继续检查：下标 ${f.dupIdx} 的旧 ${glyph(s[f.dupIdx ?? 0])} 是否还在窗口里。`,
        formula: `${k('l')}: ${f.removedIdx} → <b>${f.l}</b> &nbsp; 移除 ${k(`"${f.removed}"`)}`,
      }
    case 'expand': {
      const winStr2 = `[${s.slice(f.l, f.r + 1).join('')}]`
      const tail = f.newMax
        ? ` 长度 ${f.len} 超过了之前的最长记录，更新 max。`
        : ` 当前长度 ${f.len} 没有超过最长记录 ${f.max}。`
      return {
        kind: f.newMax ? '刷新最长' : '扩张窗口',
        kindCls: f.newMax ? 'ok-strong' : 'ok',
        title: `s[${f.r}] = ${glyph(f.c!)} 加入窗口，无重复长度 ${f.len}${f.newMax ? '（新纪录！）' : ''}`,
        desc: `旧的重复字符已经被移出，把 ${tok(glyph(f.c!), 'match')} 记入哈希表（位置 ${f.r}）。窗口 ${k(`[${f.l}, ${f.r}]`)} = ${tok(winStr2, 'match')} 内没有重复字符。${tail}`,
        formula: `${k(`r = ${f.r}`)} &nbsp; ${k(`len = r − l + 1 = ${f.len}`)} &nbsp; ${k(`max = ${f.max}`)}`,
      }
    }
    default:
      return {
        kind: '完成',
        kindCls: 'ok-strong',
        title: `扫描结束：最长无重复子串长度为 ${f.max}`,
        desc: `右指针走到末尾，最长无重复字符子串是 ${tok(f.best, 'match')}（下标 ${k(`${f.bestL}..${f.bestR}`)}），长度 <b>${f.max}</b>。左右指针都只向右移动，总时间复杂度 ${k('O(n)')}。`,
        formula: `${k(`max = ${f.max}`)} &nbsp; ${k(`子串 = "${f.best}"`)} &nbsp; ${k('O(n)')}`,
      }
  }
}

export default function SlidingWindowDemo() {
  const [input, setInput] = useState(PRESETS[0].s)
  const [chars, setChars] = useState(() => Array.from(PRESETS[0].s))
  const [runId, setRunId] = useState(0)
  const [error, setError] = useState('')

  const trace = useMemo(() => buildTrace(chars), [chars])
  const player = useLabPlayer(trace.frames.length, runId)
  const f = trace.frames[player.step] ?? trace.frames[0]
  const n = chars.length
  const { ref: wrapRef, cell } = useFitCell(Math.max(1, n), {
    min: 26,
    max: 48,
    gap: 6,
    padding: 36,
    reserve: 88,
  })

  const apply = (text = input) => {
    const arr = Array.from(text)
    const errs: string[] = []
    if (!arr.length) errs.push('字符串不能为空')
    if (arr.length > MAX_N) errs.push(`字符串最多 ${MAX_N} 个字符（当前 ${arr.length} 个）`)
    if (errs.length) {
      setError(`${errs.join('；')}。`)
      return
    }
    setError('')
    setChars(arr)
    setRunId((x) => x + 1)
  }

  const info = describe(f, chars)
  const tags: { idx: number; cls: string; text: string }[] = []
  if (f.action === 'init') tags.push({ idx: 0, cls: 'l', text: 'l' })
  else if (f.action === 'done') {
    tags.push({ idx: f.bestL!, cls: 'l', text: 'bestL' })
    tags.push({ idx: f.bestR!, cls: 'r', text: 'bestR' })
  } else if (f.action === 'dup') {
    tags.push({ idx: f.l, cls: 'l', text: 'l' })
    tags.push({ idx: f.r, cls: 'r', text: 'r' })
  } else if (f.action === 'shrink') {
    tags.push({ idx: Math.min(f.l, n - 1), cls: 'l', text: 'l' })
    tags.push({ idx: f.r, cls: 'r', text: 'r' })
  } else if (f.action === 'expand') {
    tags.push({ idx: f.l, cls: 'l', text: 'l' })
    tags.push({ idx: f.r, cls: 'r', text: 'r' })
  }
  const byIdx: Record<number, typeof tags> = {}
  let maxLane = 1
  for (const t of tags) {
    ;(byIdx[t.idx] ||= []).push(t)
    maxLane = Math.max(maxLane, byIdx[t.idx].length)
  }
  const ptrH = 30 + (maxLane - 1) * 24

  const stats: { text: string; value: string | number; cls?: string }[] = [
    { text: 'l', value: f.l, cls: 'is-brand' },
    { text: 'r', value: f.r < 0 ? '—' : f.r, cls: 'is-amber' },
    {
      text: '当前长度',
      value: f.action === 'expand' ? f.len! : f.action === 'done' ? f.max : f.win ? f.win.length : 0,
      cls: f.action === 'expand' ? 'is-brand' : '',
    },
    { text: '最长 max', value: f.max, cls: 'is-amber' },
  ]
  if (f.action === 'done') stats.push({ text: '答案', value: `"${f.best}"`, cls: 'is-brand' })

  return (
    <DemoRoot id="sliding-window">
      <LabHero
        badge="双指针 · 算法可视化"
        title="滑动窗口：最长无重复字符子串"
        sub={
          <>
            右指针 <b>r</b> 不断向右扩张窗口；一旦遇到窗口里已有的字符，就移动左指针 <b>l</b> 把旧的重复字符挤出去，全程{' '}
            <code>l</code>、<code>r</code> 只向右走。
          </>
        }
        pills={['左右指针 + 哈希表', '每个字符进出窗口各一次', '时间 O(n)', '空间 O(字符集)']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="strInput">字符串 s（最多 28 个字符）</label>
          <input
            id="strInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 abcabcbb"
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
            presets={PRESETS.map((p) => ({ label: p.label, title: p.s }))}
            active={(idx) => PRESETS[idx].s === input}
            onPick={(idx) => {
              setInput(PRESETS[idx].s)
              apply(PRESETS[idx].s)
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
              <div className="row-body" id="rowPtrBody" style={{ height: ptrH }}>
                {chars.map((_, i) => (
                  <div key={i} className="ptr-cell" style={{ height: ptrH }}>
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
                <span className="lab-main">字符串 s</span>
                <span className="lab-sub">下标从 0 开始</span>
              </div>
              <div className="row-body" id="rowCells">
                {chars.map((ch, idx) => {
                  let cls = 'cell'
                  let inWin = false
                  let winR = f.r
                  if (f.action === 'dup' || f.action === 'shrink') winR = f.r - 1
                  if (f.action === 'done') inWin = idx >= f.bestL! && idx <= f.bestR!
                  else if (f.action !== 'init' && idx >= f.l && idx <= winR) inWin = true
                  cls += inWin ? ' in' : ' out'
                  if (f.action === 'expand' && idx === f.r) cls = 'cell just-add'
                  else if (f.action === 'expand' && f.newMax && inWin) cls += ' maxwin'
                  if (f.action === 'dup') {
                    if (idx === f.r) cls = 'cell dup'
                    else if (idx === f.dupIdx) cls += ' same'
                  }
                  if (f.action === 'shrink') {
                    if (idx === f.removedIdx) cls = 'cell drop'
                    else if (idx === f.r) cls = 'cell dup'
                    else if (idx === f.dupIdx) cls += ' same'
                  }
                  if (f.action === 'done' && inWin) cls = 'cell maxwin in'
                  return (
                    <div key={idx} className={cls}>
                      <span className="ci">{idx}</span>
                      {glyph(ch)}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="chars-row" id="charsRow">
          <span className="chars-label">哈希表 / 窗口内字符</span>
          {!f.win.length ? (
            <span className="wchar none">空</span>
          ) : (
            f.win.map((c, i) => (
              <span key={`${c}-${i}`} className="wchar">
                {glyph(c)}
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
            <i className="sw sw-in" />窗口 [l, r] 内
          </span>
          <span className="lg">
            <i className="sw sw-new" />刚加入窗口的字符
          </span>
          <span className="lg">
            <i className="sw sw-dup" />重复字符（待挤出）
          </span>
          <span className="lg">
            <i className="sw sw-same" />窗口里和它相同的旧字符
          </span>
          <span className="lg">
            <i className="sw sw-out" />窗口外
          </span>
          <span className="lg">
            <i className="sw sw-l" />左指针 l
          </span>
          <span className="lg">
            <i className="sw sw-r" />右指针 r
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
          说明：维护窗口 <code>[l, r]</code> 内所有字符互不相同；遇到重复时循环右移 <code>l</code> 直到旧位置被移出，再把新字符加入。窗口内每个字符最多被加入一次、移出一次，所以是 <code>O(n)</code>。
        </p>
      </footer>
    </DemoRoot>
  )
}
'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { DemoRoot, type SpeedKey } from '../demo-ui'

interface Step {
  stage: string
  phaseLabel: string
  kind: string
  title: string
  desc: string
  formula: string
  cand?: number
  best?: number
  off?: number
  outPeriod?: number
  probeA: number | null
  probeB: number | null
  probeEq: boolean
  matched: number[]
  mismatchAt: number | null
  scanPos: number | null
  dir: string | null
  cutPos: number | null
  period: number
  branch: string
  isPeriodic: boolean | null
  periodicK: number | null
  window: number
  memory: number
}

const PRESETS = [
  { label: '假分支 · GCAGAGAG', text: 'GCATCGCAGAGAGTATACAGTACG', pat: 'GCAGAGAG' },
  { label: '真分支 · ABAB', text: 'ABABABABAB', pat: 'ABAB' },
  { label: '经典 · EKS', text: 'GEEKSFORGEEKS', pat: 'EKS' },
  { label: '命中示例', text: 'ABCDABDABCDABD', pat: 'ABCDABD' },
]

const KIND_LABEL: Record<string, string> = { neutral: '准备', match: '相等', mismatch: '失配', shift: '移动窗口', found: '命中' }
const KIND_CLASS: Record<string, string> = {
  neutral: '',
  match: 'kind-match',
  mismatch: 'kind-mismatch',
  shift: 'kind-shift',
  found: 'kind-found',
}
const range = (a: number, b: number) => {
  const out: number[] = []
  for (let i = a; i <= b; i++) out.push(i)
  return out
}

function maxSuffixRun(pattern: string, m: number, greater: boolean, stage: string, label: string) {
  const frames: Step[] = []
  let best = -1
  let cand = 0
  let off = 1
  let outPeriod = 1
  const snap = (extra: Partial<Step>) => {
    frames.push({
      stage,
      phaseLabel: '预处理',
      kind: 'neutral',
      title: '',
      desc: '',
      formula: '',
      cand,
      best,
      off,
      outPeriod,
      probeA: null,
      probeB: null,
      probeEq: false,
      mismatchAt: null,
      scanPos: null,
      dir: null,
      cutPos: null,
      period: 0,
      branch: '',
      isPeriodic: null,
      periodicK: null,
      window: -1,
      memory: -1,
      ...extra,
      matched: (extra.matched ?? []).slice(),
    })
  }
  snap({
    title: `${label}：从空后缀基准开始`,
    desc: '用候选起点 cand 和当前最大后缀起点 best 表示两个后缀，比较它们各自偏移 offset 处的字符。best = -1 表示空后缀基准。',
    formula: 'best = -1，cand = 0，offset = 1，outputPeriod = 1',
  })
  while (cand + off < m) {
    const ci = cand + off
    const bi = best + off
    const c = pattern[ci]
    const b = pattern[bi]
    const skip = greater ? c > b : c < b
    const rel = c === b ? '==' : c < b ? '<' : '>'
    if (skip) {
      const nc = cand + off
      const np = nc - best
      snap({
        kind: 'mismatch',
        probeA: ci,
        probeB: bi,
        probeEq: false,
        title: `${label}：跳过候选后缀`,
        desc: `x[${ci}] ${rel} x[${bi}]：候选后缀在偏移 ${off} 处${greater ? '更大' : '更小'}，在「${greater ? '>=' : '<='} 意义的最大后缀」里它不可能胜出。两者在 [0, offset) 完全相同，整段可以跳过：cand += offset，并用 cand - best 更新周期。`,
        formula: `x[${ci}]="${c}" ${rel} x[${bi}]="${b}" → cand：${cand} → ${nc}，offset = 1，period = ${nc} - (${best}) = ${np}`,
      })
      cand = nc
      off = 1
      outPeriod = np
    } else if (c === b) {
      if (off !== outPeriod) {
        const no = off + 1
        snap({
          kind: 'match',
          probeA: ci,
          probeB: bi,
          probeEq: true,
          title: `${label}：相等，扩大比较偏移`,
          desc: '两个后缀在该偏移处相等，还没比满一个完整周期（offset ≠ period），继续往后比较。',
          formula: `x[${ci}] = x[${bi}] = "${c}" → offset：${off} → ${no}`,
        })
        off = no
      } else {
        const nc2 = cand + outPeriod
        snap({
          kind: 'shift',
          probeA: ci,
          probeB: bi,
          probeEq: true,
          title: `${label}：比满一个周期仍相等`,
          desc: 'offset 已经等于周期，说明候选后缀与最大后缀重复了一个周期；候选起点前进一个周期，offset 回到 1 重新比较。',
          formula: `offset == period(${outPeriod}) → cand：${cand} → ${nc2}，offset = 1`,
        })
        cand = nc2
        off = 1
      }
    } else {
      const oldBest = best
      best = cand
      cand = best + 1
      off = 1
      outPeriod = 1
      snap({
        kind: 'found',
        probeA: ci,
        probeB: bi,
        probeEq: false,
        title: `${label}：候选后缀成为新的最大后缀`,
        desc: `x[${ci}] ${rel} x[${bi}]：候选后缀${greater ? '更小' : '更大'}，更新 best 为当前候选起点；之后从 cand = best + 1、offset = 1、period = 1 重新找下一个候选。`,
        formula: `x[${ci}]="${c}" ${rel} x[${bi}]="${b}" → best：${oldBest} → ${best}，cand = ${cand}，offset = 1，period = 1`,
      })
    }
  }
  snap({
    kind: 'found',
    title: `${label} 扫描结束`,
    desc: '候选起点已经越界（cand + offset ≥ m），当前 best 就是结果起点，outputPeriod 就是对应周期。',
    formula: `返回 pos = ${best}，period = ${outPeriod}`,
  })
  return { frames, pos: best, period: outPeriod }
}

function buildSteps(text: string, pattern: string): Step[] {
  const n = text.length
  const m = pattern.length
  let steps: Step[] = []
  const less = maxSuffixRun(pattern, m, false, 'maxLess', 'maxSuffixLess')
  const greater = maxSuffixRun(pattern, m, true, 'maxGreater', 'maxSuffixGreater')
  steps = steps.concat(less.frames, greater.frames)

  let cutPos = less.pos
  let period = less.period
  if (greater.pos > less.pos) {
    cutPos = greater.pos
    period = greater.period
  }

  const push = (extra: Partial<Step>) => {
    steps.push({
      stage: 'search',
      phaseLabel: '预处理',
      kind: 'neutral',
      title: '',
      desc: '',
      formula: '',
      cutPos,
      period,
      branch: '',
      isPeriodic: null,
      window: -1,
      memory: -1,
      scanPos: null,
      dir: null,
      mismatchAt: null,
      probeA: null,
      probeB: null,
      probeEq: false,
      periodicK: null,
      ...extra,
      matched: (extra.matched ?? []).slice(),
    })
  }

  push({
    stage: 'choose',
    kind: 'shift',
    title: '预处理 1：两个候选比较，取更靠右的切点',
    desc: 'maxSuffixLess 给出 (posLess, periodLess)，maxSuffixGreater 给出 (posGreater, periodGreater)。谁的后缀起点更靠右，就选谁作为切点 cutPos，周期取它对应的 period。',
    formula:
      `posLess = ${less.pos}，periodLess = ${less.period}；posGreater = ${greater.pos}，periodGreater = ${greater.period}\n` +
      `${less.pos > greater.pos ? 'posLess > posGreater' : 'posGreater ≥ posLess'} → cutPos = ${cutPos}，period = ${period}`,
  })

  const leftStr = cutPos >= 0 ? pattern.slice(0, cutPos + 1) : '(空)'
  const rightStr = cutPos + 1 <= m - 1 ? pattern.slice(cutPos + 1) : '(空)'
  push({
    stage: 'split',
    kind: 'shift',
    title: '预处理 2：按 cutPos 切分左右串',
    desc: '左串是 x[0..cutPos]（包含切点字符），右串是 x[cutPos+1..m-1]。搜索时总是先向右扫右串，再从右向左扫左串。',
    formula: `左串 x[0..${cutPos}] = ${leftStr}\n右串 x[${cutPos + 1}..${m - 1}] = ${rightStr}`,
  })

  let mismatchK = -1
  for (let k = 0; k <= cutPos; k++) {
    if (pattern[k] !== pattern[period + k]) {
      mismatchK = k
      break
    }
  }
  if (cutPos >= 0) {
    for (let k2 = 0; k2 <= Math.min(cutPos, mismatchK === -1 ? cutPos : mismatchK); k2++) {
      const eq = pattern[k2] === pattern[period + k2]
      const other = period + k2 < m ? pattern[period + k2] : '∉'
      push({
        stage: 'periodic',
        kind: eq ? 'match' : 'mismatch',
        periodicK: k2,
        probeA: k2,
        probeB: period + k2,
        probeEq: eq,
        title: `预处理 3：周期判定，比较 x[${k2}] 与 x[${period + k2}]`,
        desc: eq ? '对应字符相等，继续检查下一位（直到比完 x[0..cutPos]）。' : '对应字符不相等：模式串不是以 period 为周期重复的，判定为假分支。',
        formula: `x[${k2}]="${pattern[k2]}" ${eq ? '==' : '!='} x[${period + k2}]="${other}"`,
      })
      if (!eq) break
    }
  }

  const isPeriodic = mismatchK === -1
  const safePeriod = Math.max(cutPos + 1, m - cutPos - 1) + 1
  push({
    stage: 'split',
    kind: isPeriodic ? 'match' : 'mismatch',
    branch: isPeriodic ? '真分支' : '假分支',
    isPeriodic,
    period: isPeriodic ? period : safePeriod,
    title: `预处理 4：周期判定 → ${isPeriodic ? '真分支' : '假分支'}`,
    desc: isPeriodic
      ? 'x[0..cutPos] 与 x[period..period+cutPos] 全部相等：模式串以 period 为周期，走真分支，可以用 memory 记忆已确认匹配的左段。'
      : `在 k = ${mismatchK} 处不相等：走假分支（无周期），没有 memory，period 重算为 max(cutPos+1, m-cutPos-1) + 1。`,
    formula: isPeriodic
      ? `x[0..${cutPos}] == x[${period}..${period + cutPos}] → 真分支（有周期），period = ${period}`
      : `x[0..${cutPos}] != x[${period}..${period + cutPos}] → 假分支（无周期），重算 period = max(${cutPos + 1}, ${m - cutPos - 1}) + 1 = ${safePeriod}`,
  })

  if (!isPeriodic) period = safePeriod
  const branchName = isPeriodic ? '真分支' : '假分支'
  let win = 0
  let mem = -1
  const pushSearch = (extra: Partial<Step>) => {
    push({
      stage: 'search',
      phaseLabel: '搜索',
      kind: 'neutral',
      branch: branchName,
      isPeriodic,
      cutPos,
      period,
      window: win,
      memory: mem,
      ...extra,
    })
  }

  if (isPeriodic) {
    pushSearch({
      title: '搜索起点（真分支）',
      desc: 'window = 0 表示模式串对齐主串第 0 位；memory = -1 表示左串还没有已确认匹配的部分。',
      formula: `window = 0，memory = -1，period = ${period}`,
    })
    while (win <= n - m) {
      const rStart = Math.max(cutPos, mem) + 1
      const matched: number[] = []
      pushSearch({
        title: '右扫：从 max(cutPos, memory) + 1 开始',
        scanPos: rStart,
        dir: 'right',
        desc: '先向右扫右串。起点取 max(cutPos, memory) + 1：有 memory 时，之前已确认匹配的部分不重扫。',
        formula: `scanPos = max(${cutPos}, ${mem}) + 1 = ${rStart}`,
      })
      let r = rStart
      while (r < m) {
        const pc = pattern[r]
        const tc = text[win + r]
        if (pc === tc) {
          matched.push(r)
          pushSearch({
            kind: 'match',
            title: '右扫比较：相等',
            scanPos: r,
            dir: 'right',
            matched,
            desc: `x[${r}] 与 y[${win + r}] 相等，右扫继续前进一位。`,
            formula: `x[${r}] = ${pc} == y[${win + r}] = ${tc} → scanPos++`,
          })
          r++
        } else {
          pushSearch({
            kind: 'mismatch',
            title: '右扫比较：失配',
            scanPos: r,
            dir: 'right',
            matched,
            mismatchAt: r,
            desc: `右串在第 ${r} 位失配。窗口右移 scanPos - cutPos 位（已尝试的右串长度），memory 清空。`,
            formula: `x[${r}] = ${pc} != y[${win + r}] = ${tc} → window += ${r} - ${cutPos} = ${r - cutPos}，memory = -1`,
          })
          break
        }
      }
      if (r >= m) {
        pushSearch({
          title: '右串全部匹配 → 左扫',
          scanPos: cutPos,
          dir: 'left',
          matched,
          desc: '右串确认匹配。改从切点 cutPos 向左扫左串，只扫到 memory 为止（memory 左侧之前已确认匹配）。',
          formula: `scanPos = cutPos = ${cutPos}，向左扫到 memory = ${mem}`,
        })
        let l = cutPos
        while (l > mem) {
          const lp = pattern[l]
          const lt = text[win + l]
          if (lp === lt) {
            matched.push(l)
            pushSearch({
              kind: 'match',
              title: '左扫比较：相等',
              scanPos: l,
              dir: 'left',
              matched,
              desc: `x[${l}] 与 y[${win + l}] 相等，左扫继续向左一位。`,
              formula: `x[${l}] = ${lp} == y[${win + l}] = ${lt} → scanPos--`,
            })
            l--
          } else {
            pushSearch({
              kind: 'mismatch',
              title: '左扫比较：失配',
              scanPos: l,
              dir: 'left',
              matched,
              mismatchAt: l,
              desc: '左串失配。因为模式串以 period 为周期，整个模式串可以右移一个 period；右移后左端 m - period 个字符已确认匹配，更新 memory。',
              formula: `x[${l}] = ${lp} != y[${win + l}] = ${lt} → window += ${period}，memory = m - period - 1 = ${m - period - 1}`,
            })
            break
          }
        }
        if (l <= mem) {
          pushSearch({
            kind: 'found',
            title: '匹配成功！',
            scanPos: l,
            dir: 'left',
            matched: matched.concat(range(0, m - 1)),
            desc: `左右串都确认匹配，模式串完整出现在主串位置 ${win}。`,
            formula: `返回 window = ${win}（y[${win}..${win + m - 1}] == x[0..${m - 1}]）`,
          })
          return steps
        }
        const oldWin = win
        win += period
        const nextMem = m - period - 1
        pushSearch({
          kind: 'shift',
          title: '左扫失配：右移一个 period',
          memory: nextMem,
          scanPos: null,
          dir: null,
          desc: '左扫结束（失配），窗口右移一个 period，并设置 memory = m - period - 1：右移后左端这一段仍然匹配。',
          formula: `window：${oldWin} → ${win}（+${period}），memory = ${m} - ${period} - 1 = ${nextMem}`,
        })
        mem = nextMem
      } else {
        const shift = r - cutPos
        const oldWin2 = win
        win += shift
        mem = -1
        pushSearch({
          kind: 'shift',
          title: '右扫失配：小步右移',
          memory: -1,
          scanPos: null,
          dir: null,
          desc: '窗口右移 scanPos - cutPos 位；窗口变了，memory 作废清成 -1。',
          formula: `window：${oldWin2} → ${win}（+${r - cutPos} = scanPos ${r} - cutPos ${cutPos}），memory = -1`,
        })
      }
    }
  } else {
    pushSearch({
      kind: 'shift',
      title: '假分支：重算安全大步长 period',
      memory: -1,
      desc: '无周期，没有 memory 机制；period 已重算为 max(cutPos+1, m-cutPos-1) + 1，保证不漏匹配。',
      formula: `period = ${period}，window = 0`,
    })
    pushSearch({
      title: '搜索起点（假分支）',
      desc: 'window = 0。右扫每次固定从 cutPos + 1 开始，左扫必须一路扫到下标 -1。',
      formula: `window = 0，period = ${period}`,
    })
    while (win <= n - m) {
      const matchedF: number[] = []
      const r0 = cutPos + 1
      pushSearch({
        title: '右扫：固定从 cutPos + 1 开始',
        scanPos: r0,
        dir: 'right',
        matched: matchedF,
        desc: '假分支没有 memory，右扫每次都从 cutPos + 1 开始向右扫右串。',
        formula: `scanPos = cutPos + 1 = ${r0}`,
      })
      let rf = r0
      while (rf < m) {
        const pcf = pattern[rf]
        const tcf = text[win + rf]
        if (pcf === tcf) {
          matchedF.push(rf)
          pushSearch({
            kind: 'match',
            title: '右扫比较：相等',
            scanPos: rf,
            dir: 'right',
            matched: matchedF,
            desc: `x[${rf}] 与 y[${win + rf}] 相等，右扫继续前进一位。`,
            formula: `x[${rf}] = ${pcf} == y[${win + rf}] = ${tcf} → scanPos++`,
          })
          rf++
        } else {
          pushSearch({
            kind: 'mismatch',
            title: '右扫比较：失配',
            scanPos: rf,
            dir: 'right',
            matched: matchedF,
            mismatchAt: rf,
            desc: `右串失配。窗口右移 scanPos - cutPos 位。`,
            formula: `x[${rf}] = ${pcf} != y[${win + rf}] = ${tcf} → window += ${rf} - ${cutPos} = ${rf - cutPos}`,
          })
          break
        }
      }
      if (rf >= m) {
        pushSearch({
          title: '右串全部匹配 → 左扫',
          scanPos: cutPos,
          dir: 'left',
          matched: matchedF,
          desc: '右串确认匹配，从 cutPos 向左扫左串；假分支没有 memory，要扫到下标 -1 为止。',
          formula: `scanPos = cutPos = ${cutPos}，向左扫到 -1`,
        })
        let lf = cutPos
        while (lf >= 0) {
          const lpf = pattern[lf]
          const ltf = text[win + lf]
          if (lpf === ltf) {
            matchedF.push(lf)
            pushSearch({
              kind: 'match',
              title: '左扫比较：相等',
              scanPos: lf,
              dir: 'left',
              matched: matchedF,
              desc: `x[${lf}] 与 y[${win + lf}] 相等，左扫继续向左一位。`,
              formula: `x[${lf}] = ${lpf} == y[${win + lf}] = ${ltf} → scanPos--`,
            })
            lf--
          } else {
            pushSearch({
              kind: 'mismatch',
              title: '左扫比较：失配',
              scanPos: lf,
              dir: 'left',
              matched: matchedF,
              mismatchAt: lf,
              desc: '左串失配。无论对错，左扫结束后都跳一个重算后的 period。',
              formula: `x[${lf}] = ${lpf} != y[${win + lf}] = ${ltf} → window += period(${period})`,
            })
            break
          }
        }
        if (lf < 0) {
          pushSearch({
            kind: 'found',
            title: '匹配成功！',
            scanPos: lf,
            dir: 'left',
            matched: matchedF.concat(range(0, m - 1)),
            desc: `左右串都确认匹配，模式串完整出现在主串位置 ${win}。`,
            formula: `返回 window = ${win}（y[${win}..${win + m - 1}] == x[0..${m - 1}]）`,
          })
          return steps
        }
        const oldWinF = win
        win += period
        pushSearch({
          kind: 'shift',
          title: '左扫失配：跳一个 period',
          scanPos: null,
          dir: null,
          desc: '左扫结束后跳一个重算后的安全大步长 period，窗口右移。',
          formula: `window：${oldWinF} → ${win}（+${period}）`,
        })
      } else {
        const oldWinF2 = win
        const shiftF = rf - cutPos
        win += shiftF
        pushSearch({
          kind: 'shift',
          title: '右扫失配：小步右移',
          scanPos: null,
          dir: null,
          desc: '窗口右移 scanPos - cutPos 位，重新从 cutPos + 1 开始右扫。',
          formula: `window：${oldWinF2} → ${win}（+${shiftF} = scanPos ${rf} - cutPos ${cutPos}）`,
        })
      }
    }
  }

  pushSearch({
    title: '搜索结束：未找到匹配',
    scanPos: null,
    dir: null,
    desc: 'window 已经超过 n - m，主串里没有完整匹配模式串的位置。',
    formula: `window = ${win} > n - m = ${n - m} → 返回 -1`,
  })
  return steps
}

function Cell({ ch, idx, isPattern, cls }: { ch: string; idx: number; isPattern: boolean; cls?: string }) {
  return (
    <div className={`cell ${isPattern ? 'pat-cell' : 'text-cell'}${cls ? ` ${cls}` : ''}`}>
      <span className="ch">{ch === ' ' ? '␣' : ch}</span>
      <span className="idx">{idx}</span>
    </div>
  )
}

function PtrRow({ count, markers }: { count: number; markers: { at: number; label: string; cls: string }[] }) {
  const cells: ReactNode[] = []
  let seq = 0
  for (let i = 0; i < count; i++) {
    cells.push(
      <div key={i} className="pcell">
        {markers
          .filter((mk) => mk.at === i)
          .map((mk, k) => {
            const high = seq % 2 === 1
            seq++
            return (
              <span key={k} className={`tag ${mk.cls}${high ? ' lane-high' : ''}`}>
                {mk.label}
              </span>
            )
          })}
      </div>,
    )
  }
  return <>{cells}</>
}

export default function TwoWayDemo() {
  const [text, setText] = useState('GCATCGCAGAGAGTATACAGTACG')
  const [pat, setPat] = useState('GCAGAGAG')
  const [data, setData] = useState({ text: 'GCATCGCAGAGAGTATACAGTACG', pat: 'GCAGAGAG', runId: 0 })
  const [error, setError] = useState('')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<SpeedKey>('1')
  const timerRef = useRef<number | null>(null)

  const steps = useMemo(() => buildSteps(data.text, data.pat), [data])
  const last = Math.max(0, steps.length - 1)
  const s = steps[step] ?? steps[0]

  const stopPlay = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    setPlaying(false)
  }, [])

  const go = useCallback(
    (i: number) => setStep(Math.max(0, Math.min(last, i))),
    [last],
  )

  // 输入变化：回到第一步并暂停
  useEffect(() => {
    stopPlay()
    setStep(0)
  }, [data.runId, stopPlay])

  useEffect(() => {
    setStep((x) => Math.max(0, Math.min(last, x)))
  }, [last])

  const startPlay = useCallback(() => {
    if (steps.length === 0) return
    setStep((x) => (x >= last ? 0 : x))
    setPlaying(true)
  }, [last, steps.length])

  const togglePlay = useCallback(() => {
    if (playing) stopPlay()
    else startPlay()
  }, [playing, startPlay, stopPlay])

  useEffect(() => {
    if (!playing) return
    if (steps.length === 0 || step >= last) {
      setPlaying(false)
      return
    }
    const delay = Math.max(90, 820 / Number(speed))
    timerRef.current = window.setInterval(() => {
      setStep((x) => {
        if (x >= last) {
          setPlaying(false)
          return x
        }
        return x + 1
      })
    }, delay)
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [playing, speed, step >= last, last, steps.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? ''
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stopPlay()
        go(step - 1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        stopPlay()
        go(step + 1)
      } else if (e.key === ' ') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'Home') {
        e.preventDefault()
        stopPlay()
        go(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        stopPlay()
        go(last)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, last, step, stopPlay, togglePlay])

  const applyInput = (t: string, p: string) => {
    if (!t || !p) {
      setError('主串和模式串都不能为空。')
      return
    }
    if (p.length > 32 || t.length > 60) {
      setError('演示长度限制：主串最多 60 个字符，模式串最多 32 个字符。')
      return
    }
    if (p.length > t.length) {
      setError('模式串比主串还长，不可能匹配；请调整输入。')
      return
    }
    setError('')
    setData((d) => ({ text: t, pat: p, runId: d.runId + 1 }))
  }

  if (!s) return null

  const pattern = data.pat
  const n = data.text.length
  const m = pattern.length
  const stage = s.stage
  const isSearch = stage === 'search'
  const isSuffixScan = stage === 'maxLess' || stage === 'maxGreater'
  const isPeriodicStage = stage === 'periodic'
  const splitShown = stage === 'split' || stage === 'periodic' || isSearch
  const cutKnown = s.cutPos != null
  const matchedSet: Record<number, boolean> = {}
  ;(s.matched || []).forEach((i) => {
    matchedSet[i] = true
  })
  const win = s.window
  const hasWindow = isSearch && win != null && win >= 0

  const textMarkers: { at: number; label: string; cls: string }[] = []
  if (hasWindow) textMarkers.push({ at: win, label: `window=${win}`, cls: 'window' })
  if (isSearch && hasWindow && s.scanPos != null && s.scanPos >= 0 && s.scanPos < m) {
    textMarkers.push({ at: win + s.scanPos, label: s.dir === 'left' ? '左扫' : '右扫', cls: 'scan' })
  }

  const patMarkers: { at: number; label: string; cls: string }[] = []
  if (isSuffixScan) {
    if (s.probeA != null) patMarkers.push({ at: s.probeA, label: `cand+off=${s.probeA}`, cls: 'scan' })
    if (s.probeB != null) patMarkers.push({ at: s.probeB, label: `best+off=${s.probeB}`, cls: 'cut' })
  } else if (isPeriodicStage) {
    if (s.probeA != null) patMarkers.push({ at: s.probeA, label: `k=${s.probeA}`, cls: 'scan' })
    if (s.probeB != null && s.probeB >= 0 && s.probeB < m)
      patMarkers.push({ at: s.probeB, label: `period+k=${s.probeB}`, cls: 'cut' })
  } else {
    if (cutKnown && s.cutPos! >= 0 && s.cutPos! < m)
      patMarkers.push({ at: s.cutPos!, label: `cutPos=${s.cutPos}`, cls: 'cut' })
    if (isSearch && s.memory != null && s.memory >= 0 && s.memory < m)
      patMarkers.push({ at: s.memory, label: `memory=${s.memory}`, cls: 'memory' })
    if (isSearch && s.scanPos != null && s.scanPos >= 0 && s.scanPos < m) {
      patMarkers.push({ at: s.scanPos, label: `scanPos=${s.scanPos}`, cls: 'scan' })
    }
  }

  let stats: { label: string; value: string; cls?: string }[]
  if (isSuffixScan) {
    stats = [
      { label: '算法', value: stage === 'maxLess' ? 'maxSuffixLess' : 'maxSuffixGreater' },
      { label: 'best', value: String(s.best) },
      { label: 'cand', value: String(s.cand) },
      { label: 'offset', value: String(s.off) },
      { label: 'outPeriod', value: String(s.outPeriod) },
      { label: '比较', value: s.probeA != null ? `x[${s.probeA}] vs x[${s.probeB}]` : '—' },
    ]
  } else {
    stats = [
      { label: '分支', value: s.branch || (isPeriodicStage ? '判定中' : '—'), cls: s.branch ? (s.isPeriodic ? 'is-true' : 'is-false') : '' },
      { label: 'cutPos', value: cutKnown ? String(s.cutPos) : '—' },
      { label: 'period', value: cutKnown ? String(s.period) : '—' },
      { label: 'window', value: hasWindow ? String(s.window) : '—' },
      { label: 'memory', value: isSearch ? String(s.memory) : '—', cls: isSearch && s.isPeriodic && s.memory >= 0 ? 'is-memory' : '' },
      { label: 'scanPos', value: isSearch && s.scanPos != null ? String(s.scanPos) : '—' },
    ]
  }

  const applyCurrent = () => applyInput(text.trim(), pat.trim())

  return (
    <DemoRoot id="two-way">
      <header className="hero">
        <h1>Two-Way 字符串匹配可视化</h1>
        <p className="sub">
          先用 <code>maxSuffixLess</code> / <code>maxSuffixGreater</code> 求出切点 <code>cutPos</code> 与周期 <code>period</code>，把模式串切成左串和右串；搜索时先向右扫右串、再从右向左扫左串。右串失配小步跳，左扫结束后大步跳一个 <code>period</code>，整体线性 O(n + m)。
        </p>
      </header>

      <section className="card input-card">
        <div className="fields">
          <div className="field">
            <label htmlFor="textInput">主串 y（text）</label>
            <input
              id="textInput"
              type="text"
              spellCheck={false}
              autoComplete="off"
              placeholder="例如 GCATCGCAGAGAGTATACAGTACG"
              value={text}
              onChange={(e) => setText(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyCurrent()
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="patInput">模式串 x（pattern）</label>
            <input
              id="patInput"
              type="text"
              spellCheck={false}
              autoComplete="off"
              placeholder="例如 GCAGAGAG"
              value={pat}
              onChange={(e) => setPat(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyCurrent()
              }}
            />
          </div>
          <button id="applyBtn" className="btn btn-primary" type="button" onClick={applyCurrent}>
            生成演示
          </button>
        </div>
        <div className="presets" id="presets">
          <span>示例：</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="chip-btn"
              onClick={(e) => {
                setText(p.text)
                setPat(p.pat)
                applyInput(p.text, p.pat)
                e.currentTarget.blur()
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <section className="card stage-card">
        <div className="stats" id="stats">
          {stats.map((st) => (
            <span key={st.label} className={`stat${st.cls ? ` ${st.cls}` : ''}`}>
              {st.label} <b>{st.value}</b>
            </span>
          ))}
        </div>
        <div className="stage-wrap">
          <div className="stage">
            <div className="group">
              <div className="row-label">
                主串 y <span className="hint">窗口 window 覆盖 [window, window + m - 1]</span>
              </div>
              <div className="ptr-row" id="ptrText">
                <PtrRow count={n} markers={textMarkers} />
              </div>
              <div className="row-body" id="rowText">
                {Array.from({ length: n }, (_, i) => {
                  let cls = ''
                  if (hasWindow && i >= win && i < win + m) cls += ' in-window'
                  if (isSearch && hasWindow) {
                    const off = i - win
                    if (off >= 0 && off < m) {
                      if (matchedSet[off]) cls += ' matched'
                      if (s.mismatchAt === off) cls += ' mismatch'
                      if (s.scanPos === off) cls += ' scan'
                    }
                  }
                  return <Cell key={i} ch={data.text[i]} idx={i} isPattern={false} cls={cls.trim()} />
                })}
              </div>
            </div>
            <div className="group">
              <div className="row-label">
                模式串 x <span className="hint">左串 x[0..cutPos] · 右串 x[cutPos+1..m-1]</span>
              </div>
              <div className="ptr-row" id="ptrPat">
                <PtrRow count={m} markers={patMarkers} />
              </div>
              <div className="row-body" id="rowPat">
                {Array.from({ length: m }, (_, j) => {
                  let cls = ''
                  if (isSuffixScan) {
                    if (s.probeA === j) cls += ' probe-a'
                    if (s.probeB === j) cls += ' probe-b'
                    if (s.probeA === j || s.probeB === j) {
                      if (s.probeEq) cls += ' probe-ok'
                      else if (s.probeA === j) cls += ' probe-bad'
                    }
                  } else if (isPeriodicStage) {
                    if (cutKnown) cls += j <= s.cutPos! ? ' left-part' : ' right-part'
                    if (s.probeA === j) cls += ' probe-a'
                    if (s.probeB === j) cls += ' probe-b'
                    if (s.probeA === j || s.probeB === j) cls += s.probeEq ? ' probe-ok' : ' probe-bad'
                  } else if (splitShown && !isSearch) {
                    if (cutKnown) cls += j <= s.cutPos! ? ' left-part' : ' right-part'
                  } else if (isSearch) {
                    if (matchedSet[j]) cls += ' matched'
                    if (s.mismatchAt === j) cls += ' mismatch'
                    if (s.scanPos === j) cls += ' scan'
                    if (cutKnown && j <= s.cutPos!) cls += ' cut-cell'
                  }
                  return <Cell key={j} ch={pattern[j]} idx={j} isPattern cls={cls.trim()} />
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="legend">
          <span>
            <i className="sw left" />左串 x[0..cutPos]
          </span>
          <span>
            <i className="sw right" />右串 x[cutPos+1..m-1]
          </span>
          <span>
            <i className="sw ok" />已确认相等
          </span>
          <span>
            <i className="sw bad" />失配 / 不等
          </span>
          <span id="legendHint">预处理比较：cand+off（候选后缀）与 best+off（当前最大后缀）；周期判定：k 与 period+k</span>
          <span>搜索：scanPos 当前扫描位置</span>
          <span>memory：左串已确认匹配到的最右下标（仅真分支）</span>
        </div>
      </section>

      <section className="card explain-card" aria-live="polite">
        <div className="explain-top">
          <span className="step-no" id="stepNo">
            第 {step + 1} / {steps.length} 步
          </span>
          <span className={`step-kind ${KIND_CLASS[s.kind] ?? ''}`} id="stepKind">
            {KIND_LABEL[s.kind] ?? s.kind}
          </span>
          <span id="stepPhase">
            阶段：{s.phaseLabel || (isSearch ? '搜索' : '预处理')}
            {s.branch ? ` · ${s.branch}` : ''}
          </span>
        </div>
        <h2 className="step-title" id="stepTitle">
          {s.title}
        </h2>
        <p className="step-desc" id="stepDesc">
          {s.desc}
        </p>
        <div className="formula" id="formula">
          {s.formula || '—'}
        </div>
      </section>

      <section className="card playback-card">
        <div className="controls">
          <button
            className="btn"
            id="resetBtn"
            type="button"
            title="回到第一步 (Home)"
            onClick={(e) => {
              stopPlay()
              go(0)
              e.currentTarget.blur()
            }}
          >
            ↺ 重置
          </button>
          <button
            className="btn"
            id="prevBtn"
            type="button"
            title="上一步 (←)"
            disabled={step <= 0}
            onClick={(e) => {
              stopPlay()
              go(step - 1)
              e.currentTarget.blur()
            }}
          >
            ◀ 上一步
          </button>
          <button
            className="btn btn-primary btn-play"
            id="playBtn"
            type="button"
            title="播放 / 暂停 (空格)"
            onClick={(e) => {
              togglePlay()
              e.currentTarget.blur()
            }}
          >
            {playing ? '⏸ 暂停' : '▶ 播放'}
          </button>
          <button
            className="btn"
            id="nextBtn"
            type="button"
            title="下一步 (→)"
            disabled={step >= last}
            onClick={(e) => {
              stopPlay()
              go(step + 1)
              e.currentTarget.blur()
            }}
          >
            下一步 ▶
          </button>
          <button
            className="btn"
            id="endBtn"
            type="button"
            title="跳到最后一步 (End)"
            disabled={step >= last}
            onClick={(e) => {
              stopPlay()
              go(last)
              e.currentTarget.blur()
            }}
          >
            ⏭ 末尾
          </button>
          <span className="spacer" />
          <span className="speed-label">速度</span>
          <div className="seg" id="speedSeg">
            {(['0.5', '1', '2', '4'] as SpeedKey[]).map((sp) => (
              <button
                key={sp}
                type="button"
                className={speed === sp ? 'is-active' : ''}
                onClick={(e) => {
                  setSpeed(sp)
                  e.currentTarget.blur()
                }}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>
        <div className="scrubber-row">
          <span id="stepCur">{step + 1}</span>
          <input
            type="range"
            id="scrubber"
            min={0}
            max={last}
            value={step}
            step={1}
            aria-label="步骤进度"
            style={{ '--pct': `${last > 0 ? (step / last) * 100 : 100}%` } as CSSProperties}
            onChange={(e) => {
              stopPlay()
              go(Number(e.currentTarget.value))
            }}
          />
          <span id="stepTotal">{steps.length}</span>
        </div>
      </section>
    </DemoRoot>
  )
}
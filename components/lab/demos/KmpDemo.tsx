'use client'

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

import { DemoRoot, LabExplain, LabHero, LabPlayback, PresetButtons, SPEEDS, type StepInfo, type SpeedKey } from '../demo-ui'

interface Frame {
  action: string
  i: number | null
  j: number | null
  shift?: number
  matches?: number[]
  matchStart?: number
  oldJ?: number
  pi?: (number | null)[]
}

interface Ctx {
  text: string[]
  pat: string[]
  pi: number[]
}

const PRESETS = [
  { label: '经典匹配', text: 'ABABABCABABABC', pat: 'ABABC' },
  { label: '重叠匹配', text: 'ABABABABAB', pat: 'ABAB' },
  { label: '无匹配', text: 'ABABABAB', pat: 'ABABB' },
  { label: '单词示例', text: 'MISSISSIPPI', pat: 'ISSIP' },
]
const MAX_TEXT = 48
const MAX_PAT = 24

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const glyph = (ch: string) => (ch === ' ' ? '␣' : ch)
const tok = (ch: string, cls: string) => `<span class="tok tok-${cls}">${esc(glyph(ch))}</span>`
const k = (s: unknown) => `<code>${esc(s)}</code>`

function prefixFunction(pat: string[]) {
  const m = pat.length
  const pi = new Array<number>(m).fill(0)
  for (let i = 1, j = 0; i < m; i++) {
    while (j > 0 && pat[i] !== pat[j]) j = pi[j - 1]
    if (pat[i] === pat[j]) j++
    pi[i] = j
  }
  return pi
}

function buildMatchTrace(text: string[], pat: string[]) {
  const n = text.length
  const m = pat.length
  const pi = prefixFunction(pat)
  const frames: Frame[] = []
  const matches: number[] = []
  let i = 0
  let j = 0
  frames.push({ action: 'start', i: 0, j: 0, shift: 0, matches: [] })
  while (i < n) {
    if (text[i] === pat[j]) {
      if (j === m - 1) {
        const start = i - j
        matches.push(start)
        frames.push({ action: 'found', i, j, shift: start, matchStart: start, matches: matches.slice() })
        const oldJ = j
        i = i + 1
        j = pi[m - 1]
        if (i < n) {
          frames.push({ action: 'after-found', i, j, shift: i - j, oldJ, matches: matches.slice() })
        }
      } else {
        frames.push({ action: 'compare-match', i, j, shift: i - j, matches: matches.slice() })
        i++
        j++
      }
    } else if (j > 0) {
      frames.push({ action: 'compare-mismatch', i, j, shift: i - j, matches: matches.slice() })
      const oldJ = j
      j = pi[j - 1]
      frames.push({ action: 'fallback', i, j, shift: i - j, oldJ, matches: matches.slice() })
    } else {
      frames.push({ action: 'compare-mismatch', i, j: 0, shift: i, matches: matches.slice() })
      i++
    }
  }
  frames.push({
    action: 'done',
    i: null,
    j: null,
    shift: frames[frames.length - 1].shift ?? 0,
    matches: matches.slice(),
  })
  return { frames, pi, matches }
}

function buildPiTrace(pat: string[]) {
  const m = pat.length
  const pi: (number | null)[] = new Array(m).fill(null)
  const frames: Frame[] = []
  pi[0] = 0
  frames.push({ action: 'build-init', i: 0, j: 0, pi: pi.slice() })
  for (let i = 1; i < m; i++) {
    let j = pi[i - 1]!
    frames.push({ action: 'build-begin', i, j, pi: pi.slice() })
    while (j > 0 && pat[i] !== pat[j]) {
      frames.push({ action: 'build-mismatch', i, j, pi: pi.slice() })
      const oldJ = j
      j = pi[j - 1]!
      frames.push({ action: 'build-fallback', i, j, pi: pi.slice(), oldJ })
    }
    if (pat[i] === pat[j]) {
      const oldJ = j
      j = j + 1
      pi[i] = j
      frames.push({ action: 'build-match', i, j, pi: pi.slice(), oldJ })
    } else {
      pi[i] = 0
      frames.push({ action: 'build-nomatch', i, j: 0, pi: pi.slice() })
    }
  }
  frames.push({ action: 'build-done', i: null, j: null, pi: pi.slice() })
  return { frames, pi: pi.slice() as number[] }
}

function describe(f: Frame, ctx: Ctx): StepInfo {
  const { text, pat, pi } = ctx
  const m = pat.length
  switch (f.action) {
    case 'start':
      return {
        kind: '准备',
        kindCls: 'neutral',
        title: '开始匹配：两个指针都放在开头',
        desc: `令 ${k('i = 0')}、${k('j = 0')}，模式串与主串左端对齐。每一轮比较主串 ${k('text[i]')} 与模式串 ${k('pattern[j]')}。`,
        formula: `${k('i = 0')} &nbsp; ${k('j = 0')} &nbsp; ${k('shift = 0')}`,
      }
    case 'compare-match':
      return {
        kind: '匹配',
        kindCls: 'ok',
        title: '字符相同，i 和 j 一起右移',
        desc: `主串 ${k(`text[${f.i}]`)} = ${tok(text[f.i!], 'match')}，模式串 ${k(`pattern[${f.j}]`)} = ${tok(pat[f.j!], 'match')}，两者相同 → ${k('i++')}，${k('j++')}，继续比较下一位。`,
        formula: `${k('i')}: ${f.i} → ${f.i! + 1} &nbsp;&nbsp; ${k('j')}: ${f.j} → ${f.j! + 1}`,
      }
    case 'found': {
      const s = f.matchStart!
      const e = s + m - 1
      return {
        kind: '找到匹配',
        kindCls: 'ok-strong',
        title: `匹配成功！模式串出现在下标 ${s}`,
        desc: `主串区间 ${k(`text[${s}..${e}]`)} = ${tok(pat.join(''), 'match')}，与模式串完全一致。这是第 ${f.matches!.length} 处匹配（下标从 0 开始，也就是从第 ${s + 1} 个字符开始）。`,
        formula: `${k('起点')} = i − j = ${f.i} − ${f.j} = <b>${s}</b>${f.i! + 1 < text.length ? ' &nbsp;→ 继续找下一处' : ''}`,
      }
    }
    case 'compare-mismatch': {
      const head = `主串 ${k(`text[${f.i}]`)} = ${tok(text[f.i!], 'bad')}，模式串 ${k(`pattern[${f.j}]`)} = ${tok(pat[f.j!], 'bad')}，两者不同。`
      if (f.j! > 0) {
        return {
          kind: '失配',
          kindCls: 'bad',
          title: `失配：text[${f.i}] ≠ pattern[${f.j}]`,
          desc: `${head}前 ${f.j} 个字符已经匹配成功（绿色部分），所以主串指针 ${k('i')} 不用回退，只需借助 pi 数组把 ${k('j')} 往回退。`,
          formula: `${k('j')} ← ${k(`pi[${f.j! - 1}]`)} = <b>${pi[f.j! - 1]}</b>`,
        }
      }
      return {
        kind: '失配',
        kindCls: 'bad',
        title: '失配：首位就不相同',
        desc: `${head}此时 ${k('j = 0')}，没有可回退的前缀，直接让 ${k('i')} 右移一位，换下一个字符重新开始。`,
        formula: `${k('i')}: ${f.i} → ${f.i! + 1} &nbsp;&nbsp; ${k('j')} 保持 0`,
      }
    }
    case 'fallback':
      return {
        kind: '回退',
        kindCls: 'warn',
        title: 'j 回退，i 原地不动',
        desc: `把 ${k('j')} 从 ${f.oldJ} 回退到 ${k(`pi[${f.oldJ! - 1}]`)} = ${f.j}，相当于模式串整体右移 ${f.oldJ! - f.j!} 位；主串指针 ${k('i')} 仍停在 ${f.i}。接下来比较 ${k(`text[${f.i}]`)} 与 ${k(`pattern[${f.j}]`)}。`,
        formula: `${k('j')}: ${f.oldJ} → <b>${f.j}</b> &nbsp;&nbsp; ${k(`i = ${f.i}`)} 不变 &nbsp;&nbsp; ${k(`shift = i − j = ${f.shift}`)}`,
      }
    case 'after-found':
      return {
        kind: '继续',
        kindCls: 'warn',
        title: '找到一处后，怎么继续找下一处？',
        desc: `主串指针 ${k('i')} 前进到 ${f.i}，同时令 ${k('j')} = ${k(`pi[${f.oldJ}]`)} = ${f.j}，模式串对齐到下标 ${f.shift} 继续向后扫描——这样不会漏掉可能的重叠匹配。`,
        formula: `${k('i')} → ${f.i} &nbsp;&nbsp; ${k('j')} = pi[${f.oldJ}] = <b>${f.j}</b>`,
      }
    case 'done': {
      const list = f.matches!.length ? `，起点下标为 ${f.matches!.join('、')}` : ''
      return {
        kind: '完成',
        kindCls: 'neutral',
        title: '匹配结束',
        desc: `主串指针 ${k('i')} 已经扫到末尾：共找到 <b>${f.matches!.length}</b> 处匹配${list}。整个过程 ${k('i')} 只前进不回退，总时间复杂度 ${k('O(n + m)')}。`,
        formula: f.matches!.length ? `${k('匹配起点')}: ${f.matches!.join(' , ')}` : k('没有找到匹配'),
      }
    }
    case 'build-init':
      return {
        kind: '初始化',
        kindCls: 'neutral',
        title: '初始化 pi[0] = 0',
        desc: `长度为 1 的前缀没有真前缀和真后缀，所以 ${k('pi[0] = 0')}。接下来依次计算 ${k('pi[1]')} … ${k(`pi[${m - 1}]`)}：${k('pi[i]')} 表示 pattern[0..i] 的最长相等真前后缀长度。`,
        formula: k('pi[0] = 0'),
      }
    case 'build-begin':
      return {
        kind: '开始',
        kindCls: 'neutral',
        title: `计算 pi[${f.i}]`,
        desc: `先取候选长度 ${k(`j = pi[${f.i! - 1}] = ${f.j}`)}，再比较当前字符 ${k(`pattern[${f.i}]`)} = ${tok(pat[f.i!], 'i')} 与候选位置 ${k(`pattern[${f.j}]`)} = ${tok(pat[f.j!], 'j')}。`,
        formula: `${k(`i = ${f.i}`)} &nbsp;&nbsp; ${k(`j = pi[${f.i! - 1}] = ${f.j}`)}`,
      }
    case 'build-match':
      return {
        kind: '匹配',
        kindCls: 'ok',
        title: `字符相同：pi[${f.i}] = ${f.j}`,
        desc: `候选字符 ${k(`pattern[${f.oldJ}]`)} = ${tok(pat[f.oldJ!], 'match')} 与当前字符 ${k(`pattern[${f.i}]`)} = ${tok(pat[f.i!], 'match')} 相同，最长相等前后缀长度加 1，得到 ${k(`pi[${f.i}] = ${f.j}`)}。`,
        formula: `${k(`pi[${f.i}]`)} = j + 1 = <b>${f.j}</b>`,
      }
    case 'build-nomatch':
      return {
        kind: '失配',
        kindCls: 'bad',
        title: `j = 0 且字符不同：pi[${f.i}] = 0`,
        desc: `候选位置已经在开头（${k('j = 0')}），${k(`pattern[${f.i}]`)} = ${tok(pat[f.i!], 'bad')} 与 ${k('pattern[0]')} = ${tok(pat[0], 'bad')} 仍不相同，不存在相等的真前后缀：${k(`pi[${f.i}] = 0`)}。`,
        formula: `${k(`pi[${f.i}]`)} = <b>0</b>`,
      }
    case 'build-mismatch':
      return {
        kind: '失配',
        kindCls: 'bad',
        title: '候选前缀失配，继续回退 j',
        desc: `当前字符 ${k(`pattern[${f.i}]`)} = ${tok(pat[f.i!], 'bad')} 与 ${k(`pattern[${f.j}]`)} = ${tok(pat[f.j!], 'bad')} 不同，长度为 ${f.j} 的候选前缀行不通，要在候选前缀内部找更短的相等前后缀：${k(`j = pi[${f.j! - 1}] = ${pi[f.j! - 1]}`)}。`,
        formula: `${k('j')}: ${f.j} → ${k(`pi[${f.j! - 1}]`)} = <b>${pi[f.j! - 1]}</b>`,
      }
    case 'build-fallback':
      return {
        kind: '回退',
        kindCls: 'warn',
        title: 'j 回退到更短的候选',
        desc: `把 ${k('j')} 从 ${f.oldJ} 回退到 ${k(`pi[${f.oldJ! - 1}]`)} = ${f.j}，接着用 ${k(`pattern[${f.j}]`)} 与 ${k(`pattern[${f.i}]`)} 继续比较。`,
        formula: `${k('j')}: ${f.oldJ} → <b>${f.j}</b>`,
      }
    default:
      return {
        kind: '完成',
        kindCls: 'neutral',
        title: 'next（pi）数组构建完成',
        desc: `最终得到 ${k(`pi = [${(f.pi ?? []).join(', ')}]`)}，它记录模式串每个前缀的最长相等真前后缀长度，是匹配时 ${k('j')} 回退的依据。构建过程总复杂度 ${k('O(m)')}。点击下方「去匹配 →」，看看它在匹配时如何生效。`,
        formula: `${k('pi')} = [${(f.pi ?? []).join(', ')}]`,
      }
  }
}

function cellHtml(idx: number, ch: string, baseCls: string, stateCls: string) {
  return (
    <div key={idx} className={`${baseCls}${stateCls ? ` ${stateCls}` : ''}`} data-k={idx}>
      <span className="ci">{idx}</span>
      {esc(glyph(ch))}
    </div>
  )
}

function ptrHtml(cls: string, label: string, idx: number) {
  return (
    <span className={`ptr ptr-${cls}`} style={{ '--idx': idx } as CSSProperties}>
      {label}
    </span>
  )
}

function frameShift(f: Frame | undefined) {
  return f?.shift ?? 0
}

export default function KmpDemo() {
  const [textText, setTextText] = useState(PRESETS[0].text)
  const [patText, setPatText] = useState(PRESETS[0].pat)
  const [data, setData] = useState<{ text: string[]; pat: string[]; runId: number }>({
    text: Array.from(PRESETS[0].text),
    pat: Array.from(PRESETS[0].pat),
    runId: 0,
  })
  const [error, setError] = useState('')

  const match = useMemo(() => buildMatchTrace(data.text, data.pat), [data])
  const build = useMemo(() => buildPiTrace(data.pat), [data])
  const ctx: Ctx = useMemo(() => ({ text: data.text, pat: data.pat, pi: match.pi }), [data, match.pi])

  const [mode, setMode] = useState<'build' | 'match'>('build')
  const [stepMap, setStepMap] = useState({ build: 0, match: 0 })
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<SpeedKey>('1')

  const frames = mode === 'build' ? build.frames : match.frames
  const step = Math.max(0, Math.min(Math.max(0, frames.length - 1), stepMap[mode]))
  const last = Math.max(0, frames.length - 1)
  const f = frames[step]

  const [size, setSize] = useState({ cell: 44, gap: 6 })
  const stageWrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const rowPiRef = useRef<HTMLDivElement>(null)
  const [overlay, setOverlay] = useState<{ d: string; midX: number; labelY: number; text: string } | null>(null)

  // 输入变化：重置到构建 pi 数组的第一帧并暂停
  useEffect(() => {
    setPlaying(false)
    setMode('build')
    setStepMap({ build: 0, match: 0 })
  }, [data.runId])

  // 切换模式/数据后 step 越界保护
  useEffect(() => {
    const bl = build.frames.length
    const ml = match.frames.length
    setStepMap((s) => ({
      build: Math.max(0, Math.min(bl - 1, s.build)),
      match: Math.max(0, Math.min(ml - 1, s.match)),
    }))
  }, [build.frames.length, match.frames.length])

  // 自适应格子宽（只改 --cell/--gap，不动页面高度）
  useLayoutEffect(() => {
    const wrap = stageWrapRef.current
    const stage = stageRef.current
    if (!wrap || !stage) return
    const fit = () => {
      const cs = getComputedStyle(stage)
      const labelW = parseFloat(cs.getPropertyValue('--label')) || 88
      const isNarrow = window.innerWidth <= 560
      const n = Math.max(1, mode === 'match' ? Math.max(data.text.length, data.pat.length) : data.pat.length)
      const padX = isNarrow ? 24 : 36
      const wrapW = Math.max(240, wrap.clientWidth - padX)
      const gap = wrapW < 520 ? 4 : 6
      const avail = wrapW - labelW - (n - 1) * gap - 2
      let cell = Math.floor(avail / n)
      cell = Math.max(24, Math.min(46, cell))
      setSize((s) => (s.cell === cell && s.gap === gap ? s : { cell, gap }))
    }
    fit()
    let raf = 0
    const onResize = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(fit)
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    ro?.observe(wrap)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [data, mode])

  // 回退箭头（SVG 叠加层）：读取 pi 行单元格的实际位置来画弧线
  useLayoutEffect(() => {
    let raf = 0
    const draw = () => {
      const stage = stageRef.current
      const row = rowPiRef.current
      if (!stage || !row || !f) {
        setOverlay(null)
        return
      }
      let oldJ: number | null | undefined = null
      let newJ: number | null | undefined = null
      if (mode === 'match' && (f.action === 'fallback' || f.action === 'after-found')) {
        oldJ = f.oldJ
        newJ = f.j
      } else if (mode === 'build' && f.action === 'build-fallback') {
        oldJ = f.oldJ
        newJ = f.j
      }
      if (oldJ == null || newJ == null || oldJ === newJ) {
        setOverlay(null)
        return
      }
      const oldEl = row.querySelector<HTMLElement>(`[data-k="${oldJ}"]`)
      const newEl = row.querySelector<HTMLElement>(`[data-k="${newJ}"]`)
      if (!oldEl || !newEl) {
        setOverlay(null)
        return
      }
      const stageRect = stage.getBoundingClientRect()
      const a = oldEl.getBoundingClientRect()
      const b = newEl.getBoundingClientRect()
      const x1 = a.left + a.width / 2 - stageRect.left
      const y1 = a.bottom - stageRect.top + 5
      const x2 = b.left + b.width / 2 - stageRect.left
      const y2 = b.bottom - stageRect.top + 5
      const midX = (x1 + x2) / 2
      const ctrlY = Math.max(y1, y2) + 48
      setOverlay({
        d: `M ${x1} ${y1} Q ${midX} ${ctrlY} ${x2} ${y2}`,
        midX,
        labelY: Math.max(y1, y2) + 46,
        text: `j: ${oldJ} → ${newJ}`,
      })
    }
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', draw)
    let cancelled = false
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) draw()
      })
    }
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', draw)
    }
  }, [mode, step, data, size, f])

  const go = (n: number) => {
    setStepMap((s) => ({ ...s, [mode]: Math.max(0, Math.min(last, n)) }))
  }
  const stepBy = (d: number) => {
    setPlaying(false)
    go(step + d)
  }
  const jumpTo = (where: 'start' | 'end') => {
    setPlaying(false)
    go(where === 'start' ? 0 : last)
  }
  const nextAction = () => {
    if (mode === 'build' && frames.length && step >= last) {
      setPlaying(false)
      setMode('match')
      setStepMap((s) => ({ ...s, match: 0 }))
      return
    }
    stepBy(1)
  }
  const prevAction = () => {
    if (mode === 'match' && step <= 0) {
      setPlaying(false)
      setMode('build')
      setStepMap((s) => ({ ...s, build: Math.max(0, build.frames.length - 1) }))
      return
    }
    stepBy(-1)
  }
  const togglePlay = () => {
    if (playing) {
      setPlaying(false)
      return
    }
    if (frames.length === 0) return
    if (step >= last) go(0)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    if (frames.length === 0 || step >= last) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setStepMap((s) => ({ ...s, [mode]: Math.min(last, s[mode] + 1) }))
    }, SPEEDS[speed])
    return () => window.clearTimeout(timer)
  }, [playing, step, last, frames.length, mode, speed])

  const buildLenRef = useRef(build.frames.length)
  const matchLenRef = useRef(match.frames.length)
  buildLenRef.current = build.frames.length
  matchLenRef.current = match.frames.length

  // 初始 hash（如 #match=6）只应用一次；后续 hashchange 也可定位到某一步
  useEffect(() => {
    const applyHash = (raw: string) => {
      const m = /^#(match|build)(?:[=:](\d+))?$/.exec(raw || '')
      if (!m) return false
      const nextMode = m[1] as 'build' | 'match'
      setMode(nextMode)
      if (m[2] != null) {
        const len = nextMode === 'build' ? buildLenRef.current : matchLenRef.current
        const v = Math.max(0, Math.min(Math.max(0, len - 1), Number(m[2])))
        setStepMap((s) => ({ ...s, [nextMode]: v }))
      }
      return true
    }
    applyHash(window.location.hash)
    const onHash = () => applyHash(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // 同步模式与步骤到地址栏 hash（方便收藏或分享某一步）
  useEffect(() => {
    try {
      const want = `#${mode}=${step}`
      if (window.location.hash !== want) window.history.replaceState(window.history.state, '', want)
    } catch {
      /* ignore */
    }
  }, [mode, step])

  // 键盘快捷键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const tag = t?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prevAction()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        nextAction()
      } else if (e.key === 'Home') {
        e.preventDefault()
        jumpTo('start')
      } else if (e.key === 'End') {
        e.preventDefault()
        jumpTo('end')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const apply = (tt = textText, pt = patText) => {
    const textArr = Array.from(tt.trim())
    const patArr = Array.from(pt.trim())
    const errs: string[] = []
    if (!textArr.length) errs.push('主串不能为空')
    if (!patArr.length) errs.push('模式串不能为空')
    if (textArr.length > MAX_TEXT) errs.push(`主串最多 ${MAX_TEXT} 个字符（当前 ${textArr.length} 个）`)
    if (patArr.length > MAX_PAT) errs.push(`模式串最多 ${MAX_PAT} 个字符（当前 ${patArr.length} 个）`)
    if (errs.length) {
      setError(`${errs.join('；')}。`)
      return
    }
    setError('')
    setData((d) => ({ text: textArr, pat: patArr, runId: d.runId + 1 }))
  }

  const switchMode = (next: 'build' | 'match') => {
    if (next === mode) return
    setPlaying(false)
    setMode(next)
  }

  if (!f) return null

  const text = data.text
  const pat = data.pat
  const m = pat.length
  const isSearch = mode === 'match'
  const shift = frameShift(f)
  const d = describe(f, ctx)

  // ---- 指针行 ----
  const rowPtrText = (
    <div className="row ptr-row" id="rowPtrText" style={{ display: isSearch ? '' : 'none' }}>
      <div className="row-label" />
      <div className="row-body">{isSearch && f.i != null ? ptrHtml('i', 'i', f.i) : null}</div>
    </div>
  )
  const rowPtrPatA = (
    <div className="row ptr-row row--pat" id="rowPtrPatA">
      <div className="row-label" />
      <div className="row-body">
        {isSearch ? (f.j != null ? ptrHtml('j', 'j', f.j) : null) : f.i != null ? ptrHtml('i', 'i', f.i) : null}
      </div>
    </div>
  )
  const rowPtrPatB = (
    <div className="row ptr-row row--pat" id="rowPtrPatB" style={{ display: isSearch ? 'none' : '' }}>
      <div className="row-label" />
      <div className="row-body">{!isSearch && f.j != null ? ptrHtml('j', 'j', f.j) : null}</div>
    </div>
  )

  // ---- 主串行 ----
  const textCells: ReactNode[] = []
  if (isSearch) {
    const i = f.i
    for (let idx = 0; idx < text.length; idx++) {
      let stateCls = ''
      if (f.action === 'compare-match') {
        if (idx >= shift && idx <= i!) stateCls = idx === i ? 'cur-match' : 'matched'
      } else if (f.action === 'compare-mismatch') {
        if (idx >= shift && idx < i!) stateCls = 'matched'
        else if (idx === i) stateCls = 'bad'
      } else if (f.action === 'fallback') {
        if (idx >= shift && idx < i!) stateCls = 'matched'
        else if (idx === i) stateCls = 'next'
      } else if (f.action === 'found') {
        if (idx >= shift && idx <= i!) stateCls = 'matched'
      } else if (f.action === 'after-found') {
        if (idx === i) stateCls = 'next'
      }
      textCells.push(cellHtml(idx, text[idx], 'cell cell-text', stateCls))
    }
  }

  // ---- 模式串行 ----
  const patCls: string[] = new Array(m).fill('')
  const mark = (from: number, to: number, c: string) => {
    for (let idx = Math.max(0, from); idx <= Math.min(m - 1, to); idx++) patCls[idx] = c
  }
  if (isSearch) {
    if (f.action === 'compare-match') {
      mark(0, f.j! - 1, 'matched')
      if (f.j != null && f.j < m) patCls[f.j] = 'cur-match'
    } else if (f.action === 'compare-mismatch') {
      mark(0, f.j! - 1, 'matched')
      if (f.j != null && f.j < m) patCls[f.j] = 'bad'
    } else if (f.action === 'fallback' || f.action === 'after-found') {
      mark(0, f.j! - 1, 'matched')
      if (f.oldJ != null && f.oldJ < m) patCls[f.oldJ] = 'old'
      if (f.j !== f.oldJ && f.j != null && f.j < m) patCls[f.j] = 'next'
    } else if (f.action === 'found') {
      mark(0, m - 1, 'matched')
    }
  } else {
    if (f.action === 'build-init') {
      patCls[0] = 'cur-i'
    } else if (f.action === 'build-begin') {
      mark(0, f.j! - 1, 'matched')
      patCls[f.j!] = 'next'
      patCls[f.i!] = 'cur-i'
    } else if (f.action === 'build-match') {
      mark(0, f.j! - 1, 'matched')
      patCls[f.oldJ!] = 'cur-match'
      patCls[f.i!] = 'cur-match'
    } else if (f.action === 'build-nomatch') {
      patCls[0] = 'bad'
      patCls[f.i!] = 'bad'
    } else if (f.action === 'build-mismatch') {
      mark(0, f.j! - 1, 'matched')
      patCls[f.j!] = 'bad'
      patCls[f.i!] = 'bad'
    } else if (f.action === 'build-fallback') {
      mark(0, f.j! - 1, 'matched')
      patCls[f.oldJ!] = 'old'
      if (f.j !== f.oldJ) patCls[f.j!] = patCls[f.j!] === 'matched' ? 'next' : patCls[f.j!] || 'next'
      patCls[f.i!] = 'cur-i'
    }
  }
  const patCells = pat.map((ch, idx) => cellHtml(idx, ch, 'cell cell-pat', patCls[idx] ?? ''))

  // ---- pi 行 ----
  const vals: (number | null)[] = mode === 'build' ? f.pi ?? [] : match.pi
  let lookup = -1
  let isNew = -1
  if (isSearch) {
    if (f.action === 'compare-mismatch' && f.j! > 0) lookup = f.j! - 1
    if (f.action === 'fallback') lookup = f.oldJ! - 1
    if (f.action === 'after-found') lookup = f.oldJ!
  } else {
    if (f.action === 'build-begin') lookup = f.i! - 1
    if (f.action === 'build-match' || f.action === 'build-nomatch') isNew = f.i!
    if (f.action === 'build-mismatch') lookup = f.j! - 1
    if (f.action === 'build-fallback') lookup = f.oldJ! - 1
  }
  const piCells = pat.map((_, idx) => {
    const v = vals[idx]
    let c = 'pi-cell'
    if (v == null) c += ' unknown'
    if (idx === lookup) c += ' pi-lookup'
    if (idx === isNew) c += ' pi-new'
    return (
      <div key={idx} className={c} data-k={idx}>
        {v == null ? '·' : v}
      </div>
    )
  })

  const isBuildDone = mode === 'build' && f.action === 'build-done'
  const nextDisabled = isBuildDone ? false : step >= last
  const prevDisabled = step <= 0 && mode !== 'match'

  return (
    <DemoRoot id="kmp">
      <LabHero
        badge="字符串匹配 · 算法可视化"
        title="KMP 字符串匹配可视化"
        sub={
          <>
            主串指针 <b className="c-i">i</b> 只前进、不回退；失配时只把模式串指针 <b className="c-j">j</b> 回退到 <code>pi[j-1]</code>，已经匹配过的字符不必再比一遍。
          </>
        }
        pills={['i 永不回退', 'j ← pi[j-1]', '总复杂度 O(n + m)', '支持重叠匹配']}
      />

      <section className="card input-card">
        <div className="field">
          <label htmlFor="textInput">主串 text</label>
          <input
            id="textInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 ABABABCABABABC"
            value={textText}
            onChange={(e) => setTextText(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                apply()
              }
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="patInput">模式串 pattern</label>
          <input
            id="patInput"
            type="text"
            spellCheck={false}
            autoComplete="off"
            placeholder="例如 ABABABC"
            value={patText}
            onChange={(e) => setPatText(e.currentTarget.value)}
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
            presets={PRESETS.map((p) => ({ label: p.label, title: `${p.text}  /  ${p.pat}` }))}
            active={(idx) => PRESETS[idx].text === textText.trim() && PRESETS[idx].pat === patText.trim()}
            onPick={(idx) => {
              const p = PRESETS[idx]
              setTextText(p.text)
              setPatText(p.pat)
              apply(p.text, p.pat)
            }}
          />
        </div>
        <div className="input-error" id="inputError" role="alert" hidden={!error}>
          {error}
        </div>
      </section>

      <div className="tabs" role="tablist" aria-label="演示模式">
        <button
          className={`tab${mode === 'build' ? ' is-active' : ''}`}
          data-mode="build"
          role="tab"
          aria-selected={mode === 'build'}
          type="button"
          onClick={(e) => {
            switchMode('build')
            e.currentTarget.blur()
          }}
        >
          <span className="tab-num">1</span>构建 next（pi）数组
        </button>
        <button
          className={`tab${mode === 'match' ? ' is-active' : ''}`}
          data-mode="match"
          role="tab"
          aria-selected={mode === 'match'}
          type="button"
          onClick={(e) => {
            switchMode('match')
            e.currentTarget.blur()
          }}
        >
          <span className="tab-num">2</span>匹配过程
        </button>
      </div>

      <section className="card stage-card">
        <div className="stage-wrap" id="stageWrap" ref={stageWrapRef}>
          <div
            className="stage"
            id="stage"
            ref={stageRef}
            style={
              {
                '--cell': `${size.cell}px`,
                '--gap': `${size.gap}px`,
                '--shift': shift,
              } as CSSProperties
            }
          >
            <div className="group" id="textGroup" style={{ display: isSearch ? '' : 'none' }}>
              {rowPtrText}
              <div className="row cells-row">
                <div className="row-label">
                  <span className="lab-main">主串</span>
                  <span className="lab-sub">text</span>
                </div>
                <div className="row-body" id="rowText">
                  {textCells}
                </div>
              </div>
            </div>
            <div className="group" id="patGroup">
              {rowPtrPatA}
              {rowPtrPatB}
              <div className="row cells-row row--pat">
                <div className="row-label">
                  <span className="lab-main">模式串</span>
                  <span className="lab-sub">pattern</span>
                </div>
                <div className="row-body" id="rowPat">
                  {patCells}
                </div>
              </div>
              <div className="row pi-row row--pat">
                <div className="row-label">
                  <span className="lab-main">pi 数组</span>
                  <span className="lab-sub">最长相等前后缀</span>
                </div>
                <div className="row-body" id="rowPi" ref={rowPiRef}>
                  {piCells}
                </div>
              </div>
            </div>
            <svg className="overlay" id="overlay" aria-hidden="true">
              <defs>
                <marker id="arrowHead" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#d97706" />
                </marker>
              </defs>
              <g id="overlayContent">
                {overlay ? (
                  <>
                    <path d={overlay.d} className="fb-path" markerEnd="url(#arrowHead)" />
                    <text x={overlay.midX} y={overlay.labelY} textAnchor="middle" className="fb-label">
                      {overlay.text}
                    </text>
                  </>
                ) : null}
              </g>
            </svg>
          </div>
        </div>
        <div className="legend">
          <span className="lg">
            <i className="sw sw-match" />已匹配
          </span>
          <span className="lg">
            <i className="sw sw-cur" />当前比较（相同）
          </span>
          <span className="lg">
            <i className="sw sw-bad" />失配
          </span>
          <span className="lg">
            <i className="sw sw-next" />回退后待比较 / 当前字符
          </span>
          <span className="lg">
            <i className="sw sw-old" />回退前位置
          </span>
          <span className="lg">
            <i className="sw sw-i" />指针 i
          </span>
          <span className="lg">
            <i className="sw sw-j" />指针 j
          </span>
        </div>
      </section>

      <LabExplain step={step} total={frames.length} info={d} />
      <LabPlayback
        step={step}
        total={frames.length}
        playing={playing}
        speed={speed}
        atEnd={step >= last}
        onGoto={(n) => {
          setPlaying(false)
          go(n)
        }}
        onStepBy={stepBy}
        onJump={jumpTo}
        onToggle={togglePlay}
        onSpeed={setSpeed}
        prevDisabled={prevDisabled}
        nextDisabled={nextDisabled}
        nextLabel={isBuildDone ? '去匹配 →' : '下一步 ▶'}
        nextTitle={isBuildDone ? '切换到「匹配过程」（→）' : '下一步 (→)'}
        onNext={nextAction}
        onPrev={prevAction}
      />

      <footer className="foot">
        <p>
          说明：本页的 <code>pi</code> 数组即前缀函数（很多教材也称 <code>next</code> 数组，这里取“最长相等真前后缀长度”，不做 −1 偏移）；下标均从 0 开始，匹配时失配回退公式为 <code>j ← pi[j-1]</code>。
        </p>
      </footer>
    </DemoRoot>
  )
}
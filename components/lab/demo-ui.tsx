'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'

export type SpeedKey = '0.5' | '1' | '2' | '4'

export const SPEEDS: Record<SpeedKey, number> = { '0.5': 1700, '1': 1000, '2': 560, '4': 280 }

export interface StepInfo {
  kind: string
  kindCls: string
  title: string
  desc: string
  formula: string
}

// 所有演示共用的「帧驱动 + 播放控制」状态机：
// step 是当前帧下标；输入变化时传新的 resetKey 即可回到第 1 帧并暂停。
export function useLabPlayer(total: number, resetKey?: unknown) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<SpeedKey>('1')

  useEffect(() => {
    setStep(0)
    setPlaying(false)
  }, [resetKey])

  useEffect(() => {
    setStep((s) => Math.max(0, Math.min(total - 1, s)))
  }, [total])

  const last = Math.max(0, total - 1)
  const atEnd = step >= last

  const pause = useCallback(() => setPlaying(false), [])

  const goto = useCallback(
    (s: number) => {
      setPlaying(false)
      setStep(Math.max(0, Math.min(last, s)))
    },
    [last],
  )

  const stepBy = useCallback(
    (d: number) => {
      setPlaying(false)
      setStep((s) => Math.max(0, Math.min(last, s + d)))
    },
    [last],
  )

  const jumpTo = useCallback(
    (where: 'start' | 'end') => {
      setPlaying(false)
      setStep(where === 'start' ? 0 : last)
    },
    [last],
  )

  const play = useCallback(() => {
    if (total <= 0) return
    setStep((s) => (s >= last ? 0 : s))
    setPlaying(true)
  }, [last, total])

  const togglePlay = useCallback(() => {
    if (playing) setPlaying(false)
    else play()
  }, [play, playing])

  useEffect(() => {
    if (!playing) return
    if (total <= 0 || step >= last) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(last, s + 1))
    }, SPEEDS[speed])
    return () => window.clearTimeout(timer)
  }, [playing, step, total, last, speed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const tag = t?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return
      // Ctrl / ⌘ + ←/→ 留给外层「上一个 / 下一个演示」导航
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepBy(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepBy(1)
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
  }, [jumpTo, stepBy, togglePlay])

  return { step, playing, speed, setSpeed, atEnd, pause, goto, stepBy, jumpTo, togglePlay }
}

// 自适应舞台格子的宽度：只在容器宽度变化时重算一次格子尺寸。
export function useFitCell(
  colCount: number,
  opts: {
    min: number
    max: number
    gap?: number | ((width: number) => number)
    padding?: number
    reserve?: number
  },
) {
  const ref = useRef<HTMLDivElement>(null)
  const { min, max, gap = 6, padding = 8, reserve = 0 } = opts
  const [cell, setCell] = useState(max)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !colCount) return
    const fit = () => {
      const w = Math.max(240, el.clientWidth - padding)
      const g = typeof gap === 'function' ? gap(w) : gap
      let next = Math.floor((w - reserve - (colCount - 1) * g - 4) / colCount)
      next = Math.max(min, Math.min(max, next))
      setCell(next)
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    let raf = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(fit)
    })
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [colCount, min, max, gap, padding, reserve])

  return { ref, cell: Math.max(min, Math.min(max, cell)) }
}

export function LabHero({
  badge,
  title,
  sub,
  pills,
}: {
  badge: string
  title: string
  sub: ReactNode
  pills: string[]
}) {
  return (
    <header className="hero">
      <span className="hero-badge">{badge}</span>
      <h1>{title}</h1>
      <p className="hero-sub">{sub}</p>
      <div className="hero-pills">
        {pills.map((p) => (
          <span key={p} className="pill">
            {p}
          </span>
        ))}
      </div>
    </header>
  )
}

export function LabExplain({ step, total, info }: { step: number; total: number; info: StepInfo }) {
  return (
    <section className="card explain-card" aria-live="polite">
      <div className="explain-main">
        <div className="explain-head">
          <span className="step-no">
            第 {step + 1} / {Math.max(1, total)} 步
          </span>
          <span className={`step-kind kind-${info.kindCls}`}>{info.kind}</span>
        </div>
        <h2 className="step-title">{info.title}</h2>
        <p className="step-desc" dangerouslySetInnerHTML={{ __html: info.desc }} />
      </div>
      <div className="formula">
        <span className="formula-label">本步要点</span>
        <div className="formula-body" dangerouslySetInnerHTML={{ __html: info.formula }} />
      </div>
    </section>
  )
}

// 与旧演示相同的播放条标记 / id，直接复用各演示的 CSS。
export function LabPlayback({
  step,
  total,
  playing,
  speed,
  atEnd,
  onGoto,
  onStepBy,
  onJump,
  onToggle,
  onSpeed,
  prevDisabled,
  nextDisabled,
  nextLabel,
  nextTitle,
  onNext,
  onPrev,
}: {
  step: number
  total: number
  playing: boolean
  speed: SpeedKey
  atEnd: boolean
  onGoto: (s: number) => void
  onStepBy: (d: number) => void
  onJump: (where: 'start' | 'end') => void
  onToggle: () => void
  onSpeed: (s: SpeedKey) => void
  prevDisabled?: boolean
  nextDisabled?: boolean
  nextLabel?: string
  nextTitle?: string
  onNext?: () => void
  onPrev?: () => void
}) {
  const last = Math.max(0, total - 1)
  const pct = last > 0 ? (step / last) * 100 : 100
  const prevOff = prevDisabled ?? step <= 0
  const nextOff = nextDisabled ?? atEnd
  const blur =
    (fn: () => void) =>
    (e: MouseEvent<HTMLButtonElement>) => {
      fn()
      e.currentTarget.blur()
    }

  return (
    <section className="card playback-card">
      <div className="buttons">
        <button className="btn" id="resetBtn" type="button" title="回到第一步 (Home)" disabled={step <= 0} onClick={blur(() => onJump('start'))}>
          ↺ 重置
        </button>
        <button className="btn" id="prevBtn" type="button" title="上一步 (←)" disabled={prevOff} onClick={blur(onPrev ?? (() => onStepBy(-1)))}>
          ◀ 上一步
        </button>
        <button className="btn btn-primary btn-play" id="playBtn" type="button" title="播放 / 暂停 (空格)" onClick={blur(onToggle)}>
          {playing ? '⏸ 暂停' : atEnd ? '↻ 重播' : '▶ 播放'}
        </button>
        <button
          className="btn"
          id="nextBtn"
          type="button"
          title={nextTitle ?? '下一步 (→)'}
          disabled={nextOff}
          onClick={blur(onNext ?? (() => onStepBy(1)))}
        >
          {nextLabel ?? '下一步 ▶'}
        </button>
        <button className="btn" id="endBtn" type="button" title="跳到最后一步 (End)" disabled={atEnd} onClick={blur(() => onJump('end'))}>
          ⏭ 末尾
        </button>
      </div>
      <div className="timeline">
        <input
          type="range"
          id="scrubber"
          min={0}
          max={last}
          value={step}
          step={1}
          aria-label="步骤进度"
          style={{ '--pct': `${pct}%` } as CSSProperties}
          onChange={(e) => onGoto(Number(e.currentTarget.value))}
        />
      </div>
      <div className="speed">
        <span className="speed-label">速度</span>
        <div className="seg" id="speedSeg">
          {(['0.5', '1', '2', '4'] as SpeedKey[]).map((s) => (
            <button key={s} type="button" className={speed === s ? 'is-active' : ''} onClick={blur(() => onSpeed(s))}>
              {s}×
            </button>
          ))}
        </div>
        <span className="kbd-hint">
          快捷键：<kbd>←</kbd>
          <kbd>→</kbd> 单步，<kbd>空格</kbd> 播放/暂停，<kbd>Home</kbd>/<kbd>End</kbd> 首尾
        </span>
      </div>
    </section>
  )
}

export function PresetButtons({
  presets,
  active,
  onPick,
}: {
  presets: { label: string; title?: string }[]
  active: (idx: number) => boolean
  onPick: (idx: number) => void
}) {
  return (
    <>
      <span className="presets-label">示例</span>
      {presets.map((p, idx) => (
        <button
          key={p.label}
          type="button"
          className={`preset-btn${active(idx) ? ' is-active' : ''}`}
          title={p.title}
          onClick={(e) => {
            onPick(idx)
            e.currentTarget.blur()
          }}
        >
          {p.label}
        </button>
      ))}
    </>
  )
}

export function DemoRoot({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id="lab-demo-root" className={`lab-demo lab-demo-${id}`}>
      <div className="page">{children}</div>
    </div>
  )
}
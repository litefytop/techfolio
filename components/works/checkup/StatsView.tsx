'use client'

// 统计报表（公卫体检 Demo · 移植自 hip-client packages/public-health/src/stats + ai-summary）：
// 三个页签 —— 体检趋势（各村近三年柱状图，按体检活跃上升 / 下降 / 平稳分组）、
// 结构分析（应体检 / 已体检分布环图 + 体检缺口 + 占比差值）、
// AI 汇总（对话式生成年度老年人健康体检工作分析：模拟流式输出 → 图表占位符内联 → 可编辑重发 / 复制 / 导出 / 打印）。
// 纯前端 mock：不调模型、不连院内服务，报告正文由统计快照按模板组织。

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  IconChartBar,
  IconCopy,
  IconFileText,
  IconPencil,
  IconPlayerStop,
  IconPrinter,
  IconRefresh,
  IconSend,
  IconSparkles,
} from '@tabler/icons-react'
import { HipHead } from '../hip-ui'
import {
  DEMO_YEAR,
  REGIONS,
  STAT_VILLAGES,
  STAT_YEARS,
  buildMockAnnualReport,
  defaultAnnualRequirements,
  formatStamp,
  ratesOf,
  trendOf,
  type TrendKind,
  type VillageRate,
  type VillageStat,
} from './data'

// ---------------------------------------------------------------------------
// 图表小件：环形图 / 正负条形列表 / 各村近三年柱状图
// ---------------------------------------------------------------------------

const DONUT_COLORS = ['#d97706', '#f59e0b', '#fbbf24', '#fcd34d', '#b45309', '#fde68a', '#92400e', '#fef3c7']

export function Donut({ data, unit = '人', digits = 0 }: { data: { label: string; value: number }[]; unit?: string; digits?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const r = 42
  const c = 2 * Math.PI * r
  let acc = 0
  return (
    <div className="chk-donut">
      <svg viewBox="0 0 120 120" role="img" aria-label="占比环形图">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#eef2f7" strokeWidth="22" />
        {total > 0 &&
          data.map((d, i) => {
            const frac = d.value / total
            const len = frac * c
            const dash = Math.max(0, len - 1.2)
            const offset = -(acc / total) * c
            acc += d.value
            return (
              <circle
                key={d.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="22"
                strokeDasharray={`${dash} ${Math.max(0.01, c - dash)}`}
                strokeDashoffset={offset}
                transform="rotate(-90 60 60)"
              />
            )
          })}
      </svg>
      <div className="chk-donut-legend">
        {data.map((d, i) => (
          <span key={d.label}>
            <i className="chk-dot" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <em>{d.label}</em>
            <b>
              {digits === 0 ? `${Math.round(d.value)} ${unit}` : `${d.value.toFixed(digits)}${unit ? ` ${unit}` : ''}`}
            </b>
          </span>
        ))}
      </div>
    </div>
  )
}

export function SignedBarList({
  data,
  format,
  color = '#d97706',
  negColor = '#64748b',
}: {
  data: { label: string; value: number }[]
  format: (v: number) => string
  color?: string
  negColor?: string
}) {
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)))
  return (
    <div className="chk-sbl">
      {data.map((d) => {
        const pct = (Math.abs(d.value) / max) * 50
        const neg = d.value < 0
        return (
          <div key={d.label} className="chk-sbl-row">
            <span>{d.label}</span>
            <div className="chk-sbl-track">
              <i
                className="chk-sbl-fill"
                style={{
                  left: neg ? `${50 - pct}%` : '50%',
                  width: `${Math.max(pct, 0.8)}%`,
                  background: neg ? negColor : color,
                }}
              />
            </div>
            <b>{format(d.value)}</b>
          </div>
        )
      })}
    </div>
  )
}

function VillageBars({ villages, years }: { villages: VillageStat[]; years: number[] }) {
  const shades = ['#fcd34d', '#f59e0b', '#b45309']
  return (
    <div className="chk-villagebars">
      {villages.map((v) => {
        const max = Math.max(1, ...years.map((y) => v.series[y] ?? 0))
        return (
          <div key={v.code} className="chk-vg">
            <div className="chk-vg-bars">
              {years.map((y, i) => {
                const val = v.series[y] ?? 0
                return (
                  <div key={y} className="chk-vg-col" title={`${y} 年：${val} 人`}>
                    <b>{val}</b>
                    <span className="chk-vg-track">
                      <i style={{ height: `${Math.max(3, (val / max) * 100)}%`, background: shades[i % shades.length] }} />
                    </span>
                    <em>{y}</em>
                  </div>
                )
              })}
            </div>
            <span className="chk-vg-name">{v.label}</span>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// AI 汇总：年度报告对话 + 图表占位符内联
// ---------------------------------------------------------------------------

interface Turn {
  role: 'user' | 'assistant'
  content: string
}

const CHART_CAPTIONS: Record<string, string> = {
  elderly_pie: '图 1　各村应体检老人分布',
  exam_pie: '图 2　各村已体检老人分布',
  gap: '图 3　各村体检缺口（已体检 − 应体检，人）',
  share: '图 4　已体检占比 − 应体检占比（百分点）',
}

/** 把 [[CHART:key]] 占位符换成内联图表，`一、` 这类小标题渲染成 h3，其余段落按段输出 */
function ReportBlocks({ content, charts }: { content: string; charts: Record<string, ReactNode> }) {
  const nodes: ReactNode[] = []
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  let para: string[] = []
  let key = 0
  const flush = () => {
    if (para.length) {
      nodes.push(
        <p key={`p${key++}`} className="chk-ai-p">
          {para.join('')}
        </p>,
      )
      para = []
    }
  }
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flush()
      continue
    }
    if (line.startsWith('[[CHART:')) {
      flush()
      const m = line.match(/^\[\[CHART:([a-z_]+)\]\]$/)
      const chart = m ? charts[m[1]] : undefined
      if (chart) nodes.push(<div key={`c${key++}`}>{chart}</div>)
      continue
    }
    if (/^[一二三四五六七八九十]+、/.test(line)) {
      flush()
      nodes.push(
        <h3 key={`h${key++}`} className="chk-ai-h">
          {line}
        </h3>,
      )
      continue
    }
    para.push(line)
  }
  flush()
  return <div className="chk-ai-doc">{nodes}</div>
}

function AiSummaryPanel({
  year,
  rates,
  groups,
  showToast,
}: {
  year: number
  rates: VillageRate[]
  groups: { up: VillageStat[]; down: VillageStat[]; flat: VillageStat[] }
  showToast: (text: string) => void
}) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState(() => defaultAnnualRequirements(year))
  const [generating, setGenerating] = useState(false)
  const [stream, setStream] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editValue, setEditValue] = useState('')
  const streamRef = useRef<{ text: string; pos: number; timer: number } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const popTotal = rates.reduce((s, r) => s + r.pop, 0)
  const examTotal = rates.reduce((s, r) => s + r.exam, 0)

  const charts = useMemo<Record<string, ReactNode>>(() => {
    const popPie = <Donut data={rates.map((r) => ({ label: r.label, value: r.pop }))} />
    const examPie = <Donut data={rates.map((r) => ({ label: r.label, value: r.exam }))} />
    const gapData = rates.map((r) => ({ label: r.label, value: r.exam - r.pop })).sort((a, b) => b.value - a.value)
    const shareData = rates
      .map((r) => ({
        label: r.label,
        value: examTotal > 0 && popTotal > 0 ? (r.exam / examTotal - r.pop / popTotal) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value)
    const figure = (key: string, body: ReactNode) => (
      <figure className="chk-fig">
        <figcaption>{CHART_CAPTIONS[key]}</figcaption>
        {body}
      </figure>
    )
    return {
      elderly_pie: figure('elderly_pie', popPie),
      exam_pie: figure('exam_pie', examPie),
      gap: figure(
        'gap',
        <SignedBarList data={gapData} format={(v) => `${v > 0 ? '+' : ''}${Math.round(v)}`} />,
      ),
      share: figure(
        'share',
        <SignedBarList data={shareData} format={(v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`} />,
      ),
    }
  }, [rates, popTotal, examTotal])

  // 切换年度 → 会话重开（对话期间快照冻结）
  useEffect(() => {
    const s = streamRef.current
    if (s) {
      window.clearInterval(s.timer)
      streamRef.current = null
    }
    setGenerating(false)
    setStream('')
    setTurns([])
    setEditingIndex(null)
    setEditValue('')
    setElapsed(0)
    setInput(defaultAnnualRequirements(year))
  }, [year])

  useEffect(
    () => () => {
      if (streamRef.current) window.clearInterval(streamRef.current.timer)
    },
    [],
  )

  useEffect(() => {
    if (!generating) return
    const timer = window.setInterval(() => setElapsed((v) => v + 1), 1000)
    return () => window.clearInterval(timer)
  }, [generating])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [turns, stream, generating])

  const startGenerate = (prompt: string) => {
    const reply = buildMockAnnualReport({
      year,
      rates,
      rising: groups.up.map((v) => v.label),
      declining: groups.down.map((v) => v.label),
      prompt,
    })
    setGenerating(true)
    setElapsed(0)
    setStream('')
    const started = { text: reply, pos: 0, timer: 0 }
    started.timer = window.setInterval(() => {
      started.pos += 16
      const partial = reply.slice(0, started.pos)
      setStream(partial)
      if (started.pos >= reply.length) {
        window.clearInterval(started.timer)
        if (streamRef.current === started) streamRef.current = null
        setGenerating(false)
        setStream('')
        setTurns((prev) => [...prev, { role: 'assistant', content: reply }])
      }
    }, 40)
    streamRef.current = started
  }

  const stopGenerate = () => {
    const s = streamRef.current
    if (!s) return
    window.clearInterval(s.timer)
    streamRef.current = null
    const partial = s.text.slice(0, s.pos).trim()
    setGenerating(false)
    setStream('')
    if (partial) setTurns((prev) => [...prev, { role: 'assistant', content: partial }])
    showToast('已停止生成，已生成的部分内容保留在上方。')
  }

  const handleSend = () => {
    if (generating) return
    const text = input.trim()
    if (!text) return
    setTurns((prev) => [...prev, { role: 'user', content: text }])
    setInput('')
    startGenerate(text)
  }

  const lastUserIndex = turns.map((t) => t.role).lastIndexOf('user')

  const saveEdited = () => {
    if (editingIndex === null) return
    const text = editValue.trim()
    if (!text) return
    setTurns([...turns.slice(0, editingIndex), { role: 'user', content: text }])
    setEditingIndex(null)
    setEditValue('')
    startGenerate(text)
  }

  const copyText = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast('报告全文已复制到剪贴板。'))
        .catch(() => showToast('浏览器未允许写入剪贴板，请手动选择正文复制。'))
    } else {
      showToast('浏览器未允许写入剪贴板，请手动选择正文复制。')
    }
  }

  const versionOf = (idx: number) => turns.slice(0, idx + 1).filter((t) => t.role === 'assistant').length

  return (
    <div className="chk-ai-card">
      <div className="chk-ai-stream" ref={scrollRef}>
        {turns.length === 0 && !generating && (
          <p className="chk-ai-welcome">
            该助手可以读取统计快照，为你生成「老年人健康体检工作分析」报告，并把图表内联到正文对应位置。在下方输入要求后发送，或直接发送默认要求。
          </p>
        )}
        {turns.map((t, idx) => {
          if (t.role === 'user') {
            if (idx === editingIndex) {
              return (
                <div key={idx} className="chk-ai-edit">
                  <textarea className="hip-tarea" rows={3} value={editValue} onChange={(e) => setEditValue(e.target.value)} />
                  <div className="chk-ai-edit-foot">
                    <button
                      type="button"
                      className="hip-btn ghost sm"
                      onClick={() => {
                        setEditingIndex(null)
                        setEditValue('')
                      }}
                    >
                      取消
                    </button>
                    <button type="button" className="hip-btn sm" disabled={!editValue.trim()} onClick={saveEdited}>
                      保存并重新生成
                    </button>
                  </div>
                </div>
              )
            }
            return (
              <div key={idx} className="chk-turn-user">
                <div className="chk-chat-user">{t.content}</div>
                {!generating && idx === lastUserIndex && (
                  <button
                    type="button"
                    className="hip-linkbtn subtle chk-turn-editbtn"
                    onClick={() => {
                      setEditingIndex(idx)
                      setEditValue(t.content)
                    }}
                  >
                    <IconPencil size={13} />
                    编辑
                  </button>
                )}
              </div>
            )
          }
          return (
            <div key={idx} className="chk-ai-report">
              <div className="chk-ai-report-head">
                <span className="chk-ai-ver">第 {versionOf(idx)} 版报告</span>
                <div className="chk-ai-actions">
                  <button type="button" className="hip-linkbtn" onClick={() => copyText(t.content)}>
                    <IconCopy size={13} />
                    复制
                  </button>
                  <button
                    type="button"
                    className="hip-linkbtn"
                    onClick={() => showToast(`Word 文档已导出：${year}年度老年人健康体检工作分析.doc（演示：不生成真实文件）。`)}
                  >
                    <IconFileText size={13} />
                    导出 Word
                  </button>
                  <button
                    type="button"
                    className="hip-linkbtn"
                    onClick={() => showToast(`已按 A4 版式生成印刷页（演示）：第 ${versionOf(idx)} 版报告，共 ${Math.max(1, Math.ceil(t.content.length / 620) + 4)} 页。`)}
                  >
                    <IconPrinter size={13} />
                    打印 / 保存 PDF
                  </button>
                </div>
              </div>
              <ReportBlocks content={t.content} charts={charts} />
            </div>
          )
        })}
        {generating && (
          <div className="chk-ai-report chk-ai-pending">
            <div className="chk-ai-report-head">
              <span className="chk-ai-ver">正在生成… 已用时 {elapsed} 秒</span>
              <button type="button" className="hip-btn sm ghost" onClick={stopGenerate}>
                <IconPlayerStop size={13} />
                停止生成
              </button>
            </div>
            {stream ? (
              <ReportBlocks content={stream} charts={charts} />
            ) : (
              <p className="chk-ai-p chk-ai-thinking">正在读取统计快照、组织结构化分析…</p>
            )}
          </div>
        )}
      </div>
      <div className="chk-ai-compose">
        <div className="chk-ai-info">
          数据就绪：{REGIONS.length} 个村，应体检 {popTotal} 人 · 对话期间快照冻结，切年或同步将重开会话
          <span className="chk-modelchip">
            <IconSparkles size={12} />
            演示模型 · 本地模拟
          </span>
        </div>
        <textarea
          className="hip-tarea chk-ai-input"
          rows={2}
          value={input}
          disabled={generating}
          placeholder={defaultAnnualRequirements(year)}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
        />
        <div className="chk-ai-compose-foot">
          <span className="hip-dim">
            快照：{year} 年 · 应体检 {popTotal} 人 · 已体检 {examTotal} 人
          </span>
          {generating ? (
            <button type="button" className="hip-btn sm ghost" onClick={stopGenerate}>
              <IconPlayerStop size={13} />
              停止生成
            </button>
          ) : (
            <button type="button" className="hip-btn sm" disabled={!input.trim()} onClick={handleSend}>
              <IconSend size={13} />
              发送
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 统计报表主视图
// ---------------------------------------------------------------------------

const TAB_LIST: { key: 'trend' | 'structure' | 'ai'; label: string }[] = [
  { key: 'trend', label: '体检趋势' },
  { key: 'structure', label: '结构分析' },
  { key: 'ai', label: 'AI 汇总' },
]

const TREND_CARDS: { key: TrendKind; title: string }[] = [
  { key: 'up', title: '体检活跃上升' },
  { key: 'down', title: '体检活跃下降' },
  { key: 'flat', title: '体检趋势平稳' },
]

export function StatsView({ showToast }: { showToast: (text: string) => void }) {
  const [tab, setTab] = useState<'trend' | 'structure' | 'ai'>('trend')
  const [year, setYear] = useState(DEMO_YEAR)
  const [lastSyncedAt, setLastSyncedAt] = useState(20261219174200)
  const [syncing, setSyncing] = useState(false)
  const [syncedVillages, setSyncedVillages] = useState(0)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    },
    [],
  )

  const rates = useMemo(() => ratesOf(year), [year])

  const groups = useMemo(() => {
    const up: VillageStat[] = []
    const down: VillageStat[] = []
    const flat: VillageStat[] = []
    for (const v of STAT_VILLAGES) {
      const t = trendOf(v, year)
      if (t === 'up') up.push(v)
      else if (t === 'down') down.push(v)
      else flat.push(v)
    }
    const byExam = (a: VillageStat, b: VillageStat) => (b.series[year] ?? 0) - (a.series[year] ?? 0)
    return { up: up.sort(byExam), down: down.sort(byExam), flat: flat.sort(byExam) }
  }, [year])

  const years = [year - 2, year - 1, year]
  const popTotal = rates.reduce((s, r) => s + r.pop, 0)
  const examTotal = rates.reduce((s, r) => s + r.exam, 0)

  const shareData = useMemo(
    () =>
      rates
        .map((r) => ({
          label: r.label,
          value: examTotal > 0 && popTotal > 0 ? (r.exam / examTotal - r.pop / popTotal) * 100 : 0,
        }))
        .sort((a, b) => b.value - a.value),
    [rates, examTotal, popTotal],
  )

  const gapData = useMemo(
    () => rates.map((r) => ({ label: r.label, value: r.exam - r.pop })).sort((a, b) => b.value - a.value),
    [rates],
  )

  const handleSync = () => {
    if (syncing) return
    setSyncing(true)
    setSyncedVillages(0)
    let done = 0
    timerRef.current = window.setInterval(() => {
      done += 1
      setSyncedVillages(done)
      if (done >= REGIONS.length) {
        if (timerRef.current) window.clearInterval(timerRef.current)
        timerRef.current = null
        setSyncing(false)
        setLastSyncedAt(20261220103000)
        showToast(`统计同步完成：成功上报 ${REGIONS.length} 个网格。`)
      }
    }, 200)
  }

  return (
    <div className="chk-stats">
      <div className="chk-stats-head">
        <HipHead
          icon={<IconChartBar size={16} />}
          title="统计报表"
          sub="公共卫生 · 数据来自 HIS 统计快照（各村应体检 / 已体检老人数）。点「从 HIS 更新」模拟逐村同步；统计报表只读，AI 年度分析可按需生成。"
        />
        <div className="chk-stats-tools">
          <div className="chk-stats-tools-row">
            <button type="button" className="hip-btn ghost sm" onClick={handleSync} disabled={syncing} title="从 HIS 更新">
              <IconRefresh size={14} className={syncing ? 'chk-spin' : ''} />
              从 HIS 更新
            </button>
            <select
              className="hip-input chk-select"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="选择统计年度"
            >
              {STAT_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y} 年
                </option>
              ))}
            </select>
          </div>
          <span className="chk-stats-sync">
            {syncing ? `同步中 ${syncedVillages}/${REGIONS.length} 村…` : `数据截至：${formatStamp(lastSyncedAt)}`}
          </span>
        </div>
      </div>

      <div className="chk-tabs" role="tablist" aria-label="统计报表页签">
        {TAB_LIST.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? 'is-on' : ''}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'trend' && (
        <div className="chk-trend">
          {TREND_CARDS.map((card) => {
            const list = groups[card.key]
            if (list.length === 0) return null
            return (
              <section key={card.key} className="chk-card">
                <h5 className="chk-card-title">
                  {card.title}
                  <span>{list.length} 村</span>
                </h5>
                <VillageBars villages={list} years={years} />
              </section>
            )
          })}
          <p className="chk-card-note">
            注：体检活跃 = 各村本年度体检人数与上一年相比的变化，变化 ≥ +3% 记为上升、≤ -3% 记为下降，其余为平稳；每村一组三根柱（{years.join(' / ')}），柱高按该村近三年峰值归一，数值标注在柱顶。
          </p>
        </div>
      )}

      {tab === 'structure' && (
        <div className="chk-struct-grid">
          <section className="chk-card">
            <h5 className="chk-card-title">
              各村应体检老人分布
              <span>合计 {popTotal} 人</span>
            </h5>
            <Donut data={rates.map((r) => ({ label: r.label, value: r.pop }))} />
          </section>
          <section className="chk-card">
            <h5 className="chk-card-title">
              各村已体检老人分布
              <span>合计 {examTotal} 人</span>
            </h5>
            <Donut data={rates.map((r) => ({ label: r.label, value: r.exam }))} />
          </section>
          <section className="chk-card">
            <h5 className="chk-card-title">
              体检缺口（已体检 − 应体检）
              <span>人</span>
            </h5>
            <SignedBarList data={gapData} format={(v) => `${v > 0 ? '+' : ''}${Math.round(v)}`} />
            <p className="chk-card-note">负值且绝对值越大的村，距离完成年度应体检人数越远，应优先补检；正值表示已超额完成。</p>
          </section>
          <section className="chk-card">
            <h5 className="chk-card-title">
              已体检占比 − 应体检占比
              <span>百分点</span>
            </h5>
            <SignedBarList data={shareData} format={(v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`} />
            <p className="chk-card-note">应体检份额明显高于已体检份额（差值为负）的村，是下一阶段最需要补量的对象。</p>
          </section>
        </div>
      )}

      {tab === 'ai' && <AiSummaryPanel year={year} rates={rates} groups={groups} showToast={showToast} />}
    </div>
  )
}
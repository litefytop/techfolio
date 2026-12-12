'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import type { Project } from '@/content/projects'
import { WORK_FLOWS } from '@/content/works'
import WorkFlowDetail from '@/components/works/WorkFlowDetail'

// 一块「电脑屏幕」：显示器边框 + 屏幕内的项目轮播（自动播放，可暂停/上一屏/下一屏）。
// 屏幕里的内容全部来自 content/projects.ts（构建期内置，零请求），不再是骨架占位。

const HOLD = 5200

type Slide = {
  kicker: string
  title: string
  text?: string
  list?: string[]
  tags?: string[]
  flow?: string[]
}

function buildSlides(p: Project): Slide[] {
  const slides: Slide[] = [
    { kicker: p.roomLabel, title: p.name, text: p.tagline, tags: p.tags },
    { kicker: '概览', title: '这个项目在做什么', text: p.summary },
    { kicker: '关键点', title: '技术要点', list: p.bullets },
    { kicker: '详情', title: '完整版会展开这些', list: p.overlaySections },
  ]
  // 有业务链路的项目（如 LIS 的 HL7 接入）：在屏幕里画一条流程，场景里不放实体图板
  if (p.flow?.length) {
    slides.splice(1, 0, {
      kicker: p.flow[0] === '检验设备' ? 'HL7 接入流程' : '业务链路',
      title: p.flow[0] === '检验设备' ? '从检验设备到 HIS' : '数据怎么流转',
      flow: p.flow,
    })
  }
  return slides
}

export default function ProjectScreen({ project, onClose }: { project: Project; onClose: () => void }) {
  const slides = useMemo(() => buildSlides(project), [project])
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [flowOpen, setFlowOpen] = useState(false)
  const hasFlow = Boolean(WORK_FLOWS[project.id])

  // 换项目时从头播
  useEffect(() => {
    setIdx(0)
    setPaused(false)
    setFlowOpen(false)
  }, [project.id])

  useEffect(() => {
    if (paused) return
    const t = window.setTimeout(() => setIdx((i) => (i + 1) % slides.length), HOLD)
    return () => window.clearTimeout(t)
  }, [idx, paused, slides.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % slides.length)
      else if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + slides.length) % slides.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [slides.length])

  const s = slides[idx]
  const next = () => setIdx((i) => (i + 1) % slides.length)
  const prev = () => setIdx((i) => (i - 1 + slides.length) % slides.length)

  return (
    <div className="overlay-mask mon-mask" onClick={onClose}>
      <div
        className={`mon${paused ? ' is-paused' : ''}`}
        style={{ '--mc': project.themeColor } as React.CSSProperties}
        role="dialog"
        aria-modal="true"
        aria-label={`${project.name} · 项目屏幕`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mon-frame">
          <div className="mon-screen">
            <div className="mon-head">
              <span className="mon-brand">
                <i className="mon-led" />
                CodeCorridor<span className="mon-sep">/</span>项目演示
              </span>
              <span className="mon-file">{project.name}.demo</span>
              <button className="mon-close" onClick={onClose} aria-label="关闭屏幕">
                ✕
              </button>
            </div>

            <div className="mon-stage" key={idx}>
              <div className="mon-kicker">{s.kicker}</div>
              <h2 className="mon-title">{s.title}</h2>
              {s.text && <p className="mon-text">{s.text}</p>}
              {s.tags && (
                <div className="mon-tags">
                  {s.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
              {s.list && (
                <ul className="mon-list">
                  {s.list.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
              {s.flow && (
                <div className="mon-flow">
                  {s.flow.map((f, i) => (
                    <Fragment key={f}>
                      {i > 0 && (
                        <span className="mon-flow-arrow" aria-hidden="true">
                          →
                        </span>
                      )}
                      <span className="mon-flow-node">
                        <i>{String(i + 1).padStart(2, '0')}</i>
                        {f}
                      </span>
                    </Fragment>
                  ))}
                </div>
              )}
            </div>

            <div className="mon-foot">
              <div className="mon-progress" aria-hidden="true">
                {slides.map((_, i) => (
                  <i key={i} className={i === idx ? 'cur' : i < idx ? 'done' : ''} />
                ))}
              </div>
              <span className="mon-count">
                {String(idx + 1).padStart(2, '0')}
                <em>/{String(slides.length).padStart(2, '0')}</em>
              </span>
              <div className="mon-keys">
                <button onClick={prev} aria-label="上一屏">
                  ‹
                </button>
                <button onClick={() => setPaused((p) => !p)} aria-label={paused ? '继续播放' : '暂停播放'}>
                  {paused ? '▶' : '❚❚'}
                </button>
                <button onClick={next} aria-label="下一屏">
                  ›
                </button>
              </div>
              {hasFlow && (
                <button className="mon-link" onClick={() => setFlowOpen(true)}>
                  项目代码 ↘
                </button>
              )}
              <a className="mon-link" href={`/#${project.anchor}`}>
                在标准版查看 ↗
              </a>
            </div>
          </div>
        </div>
        <div className="mon-neck" aria-hidden="true" />
        <div className="mon-base" aria-hidden="true" />

        {flowOpen && (
          <WorkFlowDetail projectId={project.id} themeColor={project.themeColor} onClose={() => setFlowOpen(false)} />
        )}
      </div>
    </div>
  )
}

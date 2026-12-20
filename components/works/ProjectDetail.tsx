'use client'

// 项目详情全屏覆盖层（电脑点击直达，不再有中间轮播层——2026-12-15 用户定）：
// ① 无流程数据的项目（litefy）→ 全屏内嵌在线站点（fullembed iframe，被拒/超时落兜底）；
// ② 内容型项目 → 全屏详情，顶栏即 tab 行（关闭在最右）：
//    「总览」= 原顶部介绍（标题/摘要/技术栈）+ 流程图 + 脱敏代码分片；
//    ops-web 额外有「后台管理」「分发页」与交接板组（独立总览+「工单页」，分割线分组——
//    交接板 handoff-web 与 ops-web 各自部署，是两个项目）——演示内容放进固定 1280×800 的内嵌
//    浏览器窗口（BrowserFrame），还原真实项目的比例与密度；ops-web 默认落在后台管理。
//    工单页是交接板 handoff-web（8090 独立站点）的演示，与 ops-web 同属机房工具链但各自部署。
//    其余项目默认总览，另有「在线演示」占位与「预研笔记」（projects.extra）。
// ESC / 遮罩点击 / ✕ 关闭（ESC 由 OverlayHost 统一处理，本层不重复拦截）。

import { useEffect, useMemo, useRef, useState } from 'react'
import { WORK_FLOWS, HANDOFF_FLOW } from '@/content/works'
import type { Project } from '@/content/projects'
import FlowCanvas from './FlowCanvas'
import CodePanel from './CodePanel'
import OpsWebPreview from './OpsWebPreview'
import HandoffPreview from './HandoffPreview'
import PacsPreview from './PacsPreview'
import LisPreview from './LisPreview'
import CheckupPreview from './CheckupPreview'
import BrowserFrame from './BrowserFrame'
import CloseX from '@/components/ui/CloseX'

type Mode = 'overview' | 'preview' | 'admin' | 'download' | 'handoff-overview' | 'handoff' | 'extra'

const PREVIEW_BADGE: Record<string, string> = {
  pending: '规划中 · 占位',
  demo: '可交互 Demo',
  video: '录屏演示',
}

export default function ProjectDetail({ project, onClose }: { project: Project; onClose: () => void }) {
  const flow = WORK_FLOWS[project.id]
  const site = project.links.site
  const isOps = project.id === 'ops-web'
  // 临床工作台 demo：hip-client 影像工作站（pacs）/ 检验工作站（lis）/ 公卫体检工作站（checkup）移植为可交互 Web demo
  const isClinicalDemo = flow?.clientPreview?.status === 'demo'
  const clinicalDemo =
    isClinicalDemo && project.id === 'pacs'
      ? 'pacs'
      : isClinicalDemo && project.id === 'lis'
        ? 'lis'
        : isClinicalDemo && project.id === 'checkup'
          ? 'checkup'
          : null
  // 默认 tab：ops-web 直接落到后台管理（点击电脑即见完整演示）；其余先看总览
  const defaultMode: Mode = isOps ? 'admin' : 'overview'
  const hasExtra = Boolean(project.extra?.length)

  const siteHost = useMemo(() => {
    if (!site) return null
    try {
      return new URL(site).host
    } catch {
      return site
    }
  }, [site])
  const [embedState, setEmbedState] = useState<'loading' | 'ok' | 'blocked'>('loading')
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const [mode, setMode] = useState<Mode>(defaultMode)

  // 默认选中第一个有代码分片的环节
  const defaultNode = useMemo(
    () => flow?.nodes.find((n) => (n.slices?.length ?? 0) > 0)?.id ?? null,
    [flow],
  )
  const [selected, setSelected] = useState<string | null>(defaultNode)

  // handoff-web 独立总览：流程图 + 代码分片，选中态与主作品 flow 分开维护
  const defaultHandoffNode = useMemo(
    () => HANDOFF_FLOW.nodes.find((n) => (n.slices?.length ?? 0) > 0)?.id ?? null,
    [],
  )
  const [handoffSelected, setHandoffSelected] = useState<string | null>(defaultHandoffNode)
  const handoffNode = HANDOFF_FLOW.nodes.find((n) => n.id === handoffSelected) ?? null

  // 全屏内嵌兜底计时：超时仍未确认加载成功 → 视为被拒内嵌
  const embedOpen = !flow && Boolean(site)
  useEffect(() => {
    if (!embedOpen) return
    const t = window.setTimeout(() => setEmbedState((s) => (s === 'loading' ? 'blocked' : s)), 7000)
    return () => window.clearTimeout(t)
  }, [embedOpen, site])

  // 被拒内嵌时浏览器把 frame 留在 about:blank（同源可读）；成功内嵌的跨站文档读不到 → 以此判别
  const onFrameLoad = () => {
    try {
      const doc = frameRef.current?.contentDocument
      if (doc && doc.location?.href === 'about:blank') {
        setEmbedState('blocked')
        return
      }
    } catch {
      // 跨站文档访问被拒：正常内嵌
    }
    setEmbedState((s) => (s === 'loading' ? 'ok' : s))
  }

  // —— 无流程数据、有站点：全屏内嵌在线站点（litefy）——
  if (!flow) {
    if (!site) return null
    return (
      <div className="fullembed" role="dialog" aria-modal="true" aria-label={`${project.name} · 在线站点`}>
        <div className="fullembed-bar">
          <span className="fullembed-host">{siteHost}</span>
          <span
            className={`fullembed-state${embedState === 'ok' ? ' ok' : embedState === 'blocked' ? ' bad' : ''}`}
          >
            {embedState === 'loading' ? '加载中…' : embedState === 'ok' ? '已连接' : '内嵌被拒绝'}
          </span>
          <a className="fullembed-open" href={site} target="_blank" rel="noreferrer">
            新窗口打开 ↗
          </a>
          <button className="mon-close" onClick={onClose} aria-label="关闭全屏预览">
            <CloseX />
          </button>
        </div>
        {embedState === 'blocked' ? (
          <div className="fullembed-fallback">
            <strong>{siteHost} 暂不允许被内嵌</strong>
            <p>
              站点返回了 X-Frame-Options / frame-ancestors 拒绝（或加载超时）。自己的站点（如 litefy.top）在服务端
              放开 frame 限制并重新部署后即可内嵌；现在可以先在新窗口浏览。
            </p>
            <a className="btn btn-primary btn-sm" href={site} target="_blank" rel="noreferrer">
              打开 {siteHost} ↗
            </a>
          </div>
        ) : (
          <iframe
            ref={frameRef}
            className="fullembed-frame"
            src={site}
            title={`${project.name} · ${siteHost ?? ''}`}
            onLoad={onFrameLoad}
          />
        )}
      </div>
    )
  }

  // —— 内容型项目：全屏详情 ——
  const node = flow.nodes.find((n) => n.id === selected) ?? null
  const preview = flow.clientPreview

  return (
    <div className="wf-mask" role="dialog" aria-modal="true" aria-label={flow.title} onClick={onClose}>
      <div
        className="wf-shell"
        style={{ '--oc': project.themeColor } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏 = tab 行 + 关闭（介绍已在「总览」内） */}
        <div className="wf-modes" role="tablist" aria-label="详情视图切换">
          <button
            role="tab"
            aria-selected={mode === 'overview'}
            className={`wf-mode${mode === 'overview' ? ' is-on' : ''}`}
            onClick={() => setMode('overview')}
          >
            总览
          </button>
          {isOps ? (
            <>
              <button
                role="tab"
                aria-selected={mode === 'admin'}
                className={`wf-mode${mode === 'admin' ? ' is-on' : ''}`}
                onClick={() => setMode('admin')}
              >
                后台管理
              </button>
              <button
                role="tab"
                aria-selected={mode === 'download'}
                className={`wf-mode${mode === 'download' ? ' is-on' : ''}`}
                onClick={() => setMode('download')}
              >
                分发页
              </button>
              {/* 分割线：左侧=ops-web，右侧=交接板 handoff-web（两个项目各自部署，tab 分组） */}
              <span className="wf-modes-divider" aria-hidden="true" />
              <button
                role="tab"
                aria-selected={mode === 'handoff-overview'}
                className={`wf-mode${mode === 'handoff-overview' ? ' is-on' : ''}`}
                aria-label="交接板总览"
                onClick={() => setMode('handoff-overview')}
              >
                总览
              </button>
              <button
                role="tab"
                aria-selected={mode === 'handoff'}
                className={`wf-mode${mode === 'handoff' ? ' is-on' : ''}`}
                onClick={() => setMode('handoff')}
              >
                工单页
              </button>
            </>
          ) : (
            <button
              role="tab"
              aria-selected={mode === 'preview'}
              className={`wf-mode${mode === 'preview' ? ' is-on' : ''}`}
              onClick={() => setMode('preview')}
            >
              在线演示
              {preview?.status === 'pending' && <span className="wf-mode-dot">占位</span>}
            </button>
          )}
          {hasExtra && (
            <button
              role="tab"
              aria-selected={mode === 'extra'}
              className={`wf-mode${mode === 'extra' ? ' is-on' : ''}`}
              onClick={() => setMode('extra')}
            >
              预研笔记
            </button>
          )}
          <button className="btn btn-sm btn-close wf-close" onClick={onClose} aria-label="关闭详情">
            <CloseX />
          </button>
        </div>

        <div className="wf-body">
          {mode === 'overview' ? (
            <div className="wf-overview">
              <div className="wf-intro">
                <h3>{flow.title}</h3>
                <p>{flow.summary}</p>
                <div className="wf-stack">
                  {flow.stack.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
              <div className="wf-overview-body">
                <div className="wf-flow">
                  <FlowCanvas flow={flow} selected={selected} color={project.themeColor} onSelect={setSelected} />
                </div>
                <CodePanel flow={flow} node={node} />
              </div>
            </div>
          ) : mode === 'admin' ? (
            <BrowserFrame address="http://ops-web.local:8080/litefy" badge="演示数据 · Mock">
              <OpsWebPreview view="admin" />
            </BrowserFrame>
          ) : mode === 'download' ? (
            <BrowserFrame address="https://ops-web.local/litefy/download" badge="演示数据 · Mock">
              <OpsWebPreview view="download" />
            </BrowserFrame>
          ) : mode === 'handoff-overview' ? (
            <div className="wf-overview">
              <div className="wf-intro">
                <h3>{HANDOFF_FLOW.title}</h3>
                <p>{HANDOFF_FLOW.summary}</p>
                <div className="wf-stack">
                  {HANDOFF_FLOW.stack.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
              <div className="wf-overview-body">
                <div className="wf-flow">
                  <FlowCanvas
                    flow={HANDOFF_FLOW}
                    selected={handoffSelected}
                    color={project.themeColor}
                    onSelect={setHandoffSelected}
                  />
                </div>
                <CodePanel flow={HANDOFF_FLOW} node={handoffNode} />
              </div>
            </div>
          ) : mode === 'handoff' ? (
            <BrowserFrame address="http://handoff.local:8090/" badge="演示数据 · Mock">
              <HandoffPreview />
            </BrowserFrame>
          ) : mode === 'preview' && clinicalDemo === 'pacs' ? (
            <BrowserFrame address="http://hip.local/imaging/reports" badge="演示数据 · Mock">
              <PacsPreview />
            </BrowserFrame>
          ) : mode === 'preview' && clinicalDemo === 'lis' ? (
            <BrowserFrame address="http://hip.local/lis/linked-report" badge="演示数据 · Mock">
              <LisPreview />
            </BrowserFrame>
          ) : mode === 'preview' && clinicalDemo === 'checkup' ? (
            <BrowserFrame address="http://hip.local/checkup/notice" badge="演示数据 · Mock">
              <CheckupPreview />
            </BrowserFrame>
          ) : mode === 'preview' ? (
            <div className="wf-preview">
              <div className="wf-preview-card">
                <span className="wf-preview-badge">
                  {PREVIEW_BADGE[preview?.status ?? 'pending'] ?? '规划中 · 占位'}
                </span>
                <h4>{preview?.title ?? '在线演示'}</h4>
                <p>
                  {preview?.desc ??
                    '这个作品的服务端（流程图与代码见「总览」）没有可视界面；客户端部分的可交互预览将在此处接入。'}
                </p>
                {preview?.plan && <p className="wf-preview-plan">{preview.plan}</p>}
              </div>
            </div>
          ) : (
            <div className="wf-preview wf-preview--full">
              <div className="wf-extra">
                {project.extra?.map((item) => (
                  <article key={item.title} className="wf-extra-card">
                    <span className="wf-extra-kicker">{item.kicker}</span>
                    <h4>{item.title}</h4>
                    {item.text && <p>{item.text}</p>}
                    {item.list && <ul>{item.list.map((li) => <li key={li}>{li}</li>)}</ul>}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

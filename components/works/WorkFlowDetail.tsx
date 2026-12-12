'use client'

// 作品技术详情浮层：两个 tab——
// ① 项目代码：服务端流程图（FlowCanvas）+ 代码分片面板（CodePanel）；
//    客户端节点（工作站浏览等）也在图上，前端代码分片（ts/tsx）以后直接挂它。
// ② 客户端预览：hip-client 的 demo / 录屏占位——服务端无界面可预览，客户端才有；
//    litefy 重写 hip-client 后按 clientPreview.status 接入（demo iframe / video / 截图墙）。
// 从 ProjectScreen（电脑屏幕）的「项目代码」入口打开，盖在屏幕之上；
// ESC 只关本浮层（capture 阶段拦截，不冒泡到 OverlayHost 的关屏逻辑）。

import { useEffect, useMemo, useState } from 'react'
import { WORK_FLOWS } from '@/content/works'
import type { ProjectId } from '@/content/projects'
import FlowCanvas from './FlowCanvas'
import CodePanel from './CodePanel'

type Mode = 'code' | 'preview'

const PREVIEW_BADGE: Record<string, string> = {
  pending: '规划中 · 占位',
  demo: '可交互 Demo',
  video: '录屏演示',
}

export default function WorkFlowDetail({
  projectId,
  themeColor,
  onClose,
}: {
  projectId: ProjectId
  themeColor: string
  onClose: () => void
}) {
  const flow = WORK_FLOWS[projectId]

  // 默认选中第一个有代码分片的环节
  const defaultNode = useMemo(
    () => flow?.nodes.find((n) => (n.slices?.length ?? 0) > 0)?.id ?? null,
    [flow],
  )
  const [selected, setSelected] = useState<string | null>(defaultNode)
  const [mode, setMode] = useState<Mode>('code')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  if (!flow) return null

  const node = flow.nodes.find((n) => n.id === selected) ?? null
  const preview = flow.clientPreview

  return (
    <div className="wf-mask" role="dialog" aria-modal="true" aria-label={flow.title} onClick={onClose}>
      <div
        className="wf-shell"
        style={{ '--oc': themeColor } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wf-head">
          <div className="wf-head-main">
            <h3>{flow.title}</h3>
            <p>{flow.summary}</p>
            <div className="wf-stack">
              {flow.stack.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
          <div className="wf-actions">
            {mode === 'code' && (
              <span className="wf-hint">点击节点查看对应代码 · 拖动浏览全链路</span>
            )}
            <button className="btn btn-sm btn-close" onClick={onClose} aria-label="关闭详情浮层">
              ✕
            </button>
          </div>
        </div>

        <div className="wf-modes" role="tablist" aria-label="详情视图切换">
          <button
            role="tab"
            aria-selected={mode === 'code'}
            className={`wf-mode${mode === 'code' ? ' is-on' : ''}`}
            onClick={() => setMode('code')}
          >
            项目代码
          </button>
          <button
            role="tab"
            aria-selected={mode === 'preview'}
            className={`wf-mode${mode === 'preview' ? ' is-on' : ''}`}
            onClick={() => setMode('preview')}
          >
            客户端预览
            {preview?.status === 'pending' && <span className="wf-mode-dot">占位</span>}
          </button>
        </div>

        <div className="wf-body">
          {mode === 'code' ? (
            <>
              <div className="wf-flow">
                <FlowCanvas flow={flow} selected={selected} color={themeColor} onSelect={setSelected} />
              </div>
              <CodePanel flow={flow} node={node} />
            </>
          ) : (
            <div className="wf-preview">
              <div className="wf-preview-card">
                <span className="wf-preview-badge">
                  {PREVIEW_BADGE[preview?.status ?? 'pending'] ?? '规划中 · 占位'}
                </span>
                <h4>{preview?.title ?? '客户端预览'}</h4>
                <p>
                  {preview?.desc ??
                    '这个作品的服务端（流程图与代码见「项目代码」）没有可视界面；客户端部分的可交互预览将在此处接入。'}
                </p>
                {preview?.plan && <p className="wf-preview-plan">{preview.plan}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

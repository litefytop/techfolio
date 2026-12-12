'use client'

// 代码面板：展示选中环节的脱敏代码分片（构建期 Shiki 高亮 HTML，经 FlowCodeContext 注入）。
// 节点内多分片用标签切换；分片元信息（来源 / 行区间 / 踩坑说明）直接来自 content/works 数据。

import { useEffect, useState } from 'react'
import { sliceKey } from '@/lib/flow-highlight'
import { useFlowCodeHtml } from './FlowCodeContext'
import type { FlowNode, WorkFlow } from '@/content/works/types'

export default function CodePanel({ flow, node }: { flow: WorkFlow; node: FlowNode | null }) {
  const htmlMap = useFlowCodeHtml()
  const [sliceIdx, setSliceIdx] = useState(0)

  // 切换节点时分片回到第一个
  useEffect(() => setSliceIdx(0), [node?.id])

  if (!node) {
    return (
      <div className="wf-code">
        <div className="wf-code-empty">
          <p className="wf-code-empty-title">项目代码分片</p>
          <p>左侧是这条链路的完整流程图。点击任意环节节点，这里会展开对应的脱敏代码分片与踩坑说明。</p>
        </div>
      </div>
    )
  }

  const slices = node.slices ?? []

  if (slices.length === 0) {
    return (
      <div className="wf-code">
        <div className="wf-code-head">
          <h4>{node.label}</h4>
        </div>
        <div className="wf-code-empty">
          <p>{node.desc}</p>
          <p>该节点是流程中的外部系统，不挂本项目的代码分片；自研部分的代码都在服务节点上，点击图中有分片的节点即可查看。</p>
        </div>
      </div>
    )
  }

  const idx = Math.min(sliceIdx, slices.length - 1)
  const slice = slices[idx]
  const html = htmlMap[sliceKey(flow.projectId, node.id, idx)]

  return (
    <div className="wf-code">
      <div className="wf-code-head">
        <h4>{node.label}</h4>
        <p className="wf-code-desc">{node.desc}</p>
      </div>

      {slices.length > 1 && (
        <div className="wf-code-tabs" role="tablist">
          {slices.map((s, i) => (
            <button
              key={s.title}
              role="tab"
              aria-selected={i === sliceIdx}
              className={`wf-tab${i === sliceIdx ? ' is-on' : ''}`}
              onClick={() => setSliceIdx(i)}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      <div className="wf-code-meta">
        <span className="wf-src">{slice.source}</span>
        <span className="wf-lines">{slice.lines}</span>
      </div>

      {slice.note && <p className="wf-note">{slice.note}</p>}

      <div className="wf-code-scroll">
        {html ? (
          <div className="wf-code-html" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <pre className="wf-fallback">
            <code>{slice.code}</code>
          </pre>
        )}
      </div>
    </div>
  )
}

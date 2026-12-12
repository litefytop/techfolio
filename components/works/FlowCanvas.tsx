'use client'

// 节点图画布（React Flow）：渲染 WorkFlow 的 nodes/edges，节点点击 → 选中该环节。
// 布局：节点带 pos 时按显式坐标摆位（拓扑结构手工可控），不带 pos 的落蛇形兜底；
// fitView 在全部节点完成 DOM 测量后执行一次（mount 时测量未完成会导致视口算小、
// 后续节点跑到视野外 + 边画成断线）。
// 数据层契约见 content/works/types.ts，本组件不做任何业务假设。

import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { FlowNode, WorkFlow } from '@/content/works/types'

const NODE_W = 170
const NODE_H = 58
/** 蛇形兜底布局参数（节点间距需容纳边上协议 label，过窄会被两侧节点盖住） */
const GAP_X = 180
const ROW_GAP = 150

type WfNodeData = {
  label: string
  kind: FlowNode['kind']
  desc: string
  color: string
  selected: boolean
}
type WfNodeType = Node<WfNodeData, 'wf'>

function WfNode({ data }: NodeProps<WfNodeType>) {
  return (
    <div
      className={`wf-node wf-node--${data.kind}${data.selected ? ' is-selected' : ''}`}
      title={data.desc}
    >
      {/* 通道 handle：up = 水平去程（28% 高度线）、down = 水平回程（72%）、
          bottom/top = 垂直边（父节点底边 → 子节点顶边）；往返边各走一条不重叠 */}
      <Handle type="target" position={Position.Left} id="t-up" style={{ top: '28%' }} className="wf-handle" />
      <Handle type="target" position={Position.Left} id="t-down" style={{ top: '72%' }} className="wf-handle" />
      <Handle type="target" position={Position.Top} id="t-top" className="wf-handle" />
      <span className="wf-node-kind">{data.kind}</span>
      <span className="wf-node-label">{data.label}</span>
      <Handle type="source" position={Position.Right} id="s-up" style={{ top: '28%' }} className="wf-handle" />
      <Handle type="source" position={Position.Right} id="s-down" style={{ top: '72%' }} className="wf-handle" />
      <Handle type="source" position={Position.Bottom} id="s-bottom" className="wf-handle" />
    </div>
  )
}

const nodeTypes = { wf: WfNode }

/** 布局：pos 显式坐标优先；无 pos 的节点按数组顺序蛇形兜底（每行 3 个，偶数行左→右、奇数行右→左）。 */
function layout(flow: WorkFlow, selected: string | null) {
  const posById = new Map<string, { x: number; y: number }>()
  let fallbackIdx = 0
  flow.nodes.forEach((n) => {
    if (n.pos) {
      posById.set(n.id, n.pos)
      return
    }
    const row = Math.floor(fallbackIdx / 3)
    const col = fallbackIdx % 3
    const x = (row % 2 === 0 ? col : 2 - col) * (NODE_W + GAP_X)
    posById.set(n.id, { x, y: row * (NODE_H + ROW_GAP) })
    fallbackIdx++
  })

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  posById.forEach(({ x, y }) => {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x + NODE_W)
    maxY = Math.max(maxY, y + NODE_H)
  })
  const bounds = { minX, minY, maxX, maxY }

  const colorOf = (n: FlowNode) =>
    n.kind === 'external' ? '#8a94a8' : n.kind === 'store' ? '#0ea5b7' : '#5b6cff'

  const rfNodes: WfNodeType[] = flow.nodes.map((n) => ({
    id: n.id,
    type: 'wf',
    position: posById.get(n.id)!,
    data: { label: n.label, kind: n.kind, desc: n.desc, color: colorOf(n), selected: selected === n.id },
    draggable: false,
  }))

  const handleOf = (side: 'up' | 'down' | 'v' | undefined) =>
    side === 'v' ? { sourceHandle: 's-bottom', targetHandle: 't-top' } : side === 'down' ? { sourceHandle: 's-down', targetHandle: 't-down' } : { sourceHandle: 's-up', targetHandle: 't-up' }

  const rfEdges: Edge[] = flow.edges.map((e, i) => {
    const a = posById.get(e.from)
    const b = posById.get(e.to)
    // 回程边（源在目标右侧）渲染时对调 source/target：本图无箭头，视觉完全一致，
    // 避免 smoothstep 反向绕行把线画到画布边缘之外
    const reversed = !!a && !!b && a.x > b.x
    return {
      id: `e${i}`,
      source: reversed ? e.to : e.from,
      target: reversed ? e.from : e.to,
      ...handleOf(e.side),
      label: e.label,
      type: 'smoothstep',
      style: { stroke: '#a9b4c8', strokeWidth: 1.5 },
      // 边上协议标签：深色加粗 + 不透明白底描边 + 内边距，保证可读性
      labelStyle: { fontSize: 13, fontWeight: 600, fill: '#1a2233' },
      labelBgStyle: { fill: '#ffffff', stroke: '#c2cbdc', strokeWidth: 1 },
      labelBgPadding: [8, 4],
      labelBgBorderRadius: 6,
    }
  })

  return { rfNodes, rfEdges, bounds }
}

export default function FlowCanvas(props: {
  flow: WorkFlow
  selected: string | null
  color: string
  onSelect: (id: string) => void
}) {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  )
}

function FlowCanvasInner({
  flow,
  selected,
  color,
  onSelect,
}: {
  flow: WorkFlow
  selected: string | null
  color: string
  onSelect: (id: string) => void
}) {
  const { rfNodes, rfEdges, bounds } = useMemo(() => layout(flow, selected), [flow, selected])
  const { setViewport } = useReactFlow()
  const wrapRef = useRef<HTMLDivElement>(null)

  // 手动计算 viewport：节点坐标与尺寸（170×58 固定）都是确定值，不依赖 React Flow 的
  // DOM 测量时序——fitView 在部分节点测量完成前执行会把它们排除在视野外（断线 / 节点丢失）。
  const applyViewport = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    const pad = 36
    const W = el.clientWidth
    const H = el.clientHeight
    if (!W || !H) return
    const bw = bounds.maxX - bounds.minX
    const bh = bounds.maxY - bounds.minY
    const zoom = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh, 1)
    const x = (W - bw * zoom) / 2 - bounds.minX * zoom
    const y = (H - bh * zoom) / 2 - bounds.minY * zoom
    setViewport({ x, y, zoom })
  }, [bounds, setViewport])

  useEffect(() => {
    const raf = requestAnimationFrame(() => requestAnimationFrame(applyViewport))
    return () => cancelAnimationFrame(raf)
  }, [applyViewport])

  // 容器尺寸变化（窗口 resize → wf-shell 100% 跟随）时重算
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => applyViewport())
    ro.observe(el)
    return () => ro.disconnect()
  }, [applyViewport])

  return (
    <div ref={wrapRef} className="wf-canvas light">
      <ReactFlow
      nodes={rfNodes}
      edges={rfEdges}
      nodeTypes={nodeTypes}
      minZoom={0.2}
      nodesDraggable={false}
      nodesConnectable={false}
      zoomOnScroll={false}
      panOnScroll={false}
      onNodeClick={(_, node) => onSelect(node.id)}
    >
      <Background color="#eef1f6" gap={22} />
      <Controls showInteractive={false} position="bottom-right" />
      <style>{`.react-flow__edge.selected .react-flow__edge-path { stroke: ${color}; }`}</style>
      </ReactFlow>
    </div>
  )
}

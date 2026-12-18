// 后端作品数据层类型（蓝图 docs/works-data-blueprint.md §3）
// 数据源仓库：hip-server（私有）。摘录一律脱敏改写后入库，禁止直贴原文件。

import type { ProjectId } from '../projects'

export type { ProjectId }

/** 节点类型：external = 外部系统 / service = 自研服务 / store = 存储 */
export type FlowNodeKind = 'external' | 'service' | 'store'

/** 代码分片：函数体级精选，脱敏改写后入库 */
export interface CodeSlice {
  /** 代码面板标签 */
  title: string
  /** 摘录来源（hip-server / hip-client 内相对路径） */
  source: string
  /** 原文件行区间（可溯源；原仓库更新后重摘） */
  lines: string
  /** go = 服务端分片；ts/tsx = 客户端分片（hip-client / ops-web 前端），挂在客户端节点上 */
  lang: 'go' | 'ts' | 'tsx'
  /** 脱敏改写后的代码 */
  code: string
  /** 踩坑与阅读指引 */
  note?: string
}

/**
 * 流程图节点：一个系统角色（外部系统 / 服务 / 存储）。
 * pos：画布坐标（节点左上角，px）；节点少时手工摆位最直观可控，
 * 不填则落蛇形兜底布局。
 */
export interface FlowNode {
  id: string
  label: string
  kind: FlowNodeKind
  /** 一句话职责（浮层节点说明） */
  desc: string
  /** 代码分片（external 外部系统节点不挂） */
  slices?: CodeSlice[]
  pos?: { x: number; y: number }
}

/**
 * 流程图边：系统间协议交互。
 * side 决定走哪对 handle：
 * - 'up'（默认）：右侧 28% 出 → 左侧 28% 进（水平去程）；
 * - 'down'：右侧 72% 出 → 左侧 72% 进（水平回程）；
 * - 'v'：底部中点出 → 顶部中点进（垂直连向正下方节点）。
 * 往返边（请求 / 回程）分走上下双线，label 才不会重叠。
 */
/** 客户端预览（浮层「客户端预览」tab）：服务端无界面可预览，客户端 demo / 录屏后补 */
export interface ClientPreview {
  title: string
  /** 客户端职责说明 */
  desc: string
  /** pending = 占位（litefy 重写 hip-client 后接入）；demo = 可交互 Web demo；video = 录屏 */
  status: 'pending' | 'demo' | 'video'
  /** 接入计划说明 */
  plan?: string
}

export interface WorkFlow {
  /** 归属作品 id；handoff-web 作为 ops-web 详情内的独立第二项目，也有一份流程数据 */
  projectId: ProjectId | 'handoff-web'
  title: string
  /** 浮层页头一段话（项目代码 tab 简介主体） */
  summary: string
  /** 后端技术要点标签 */
  stack: string[]
  nodes: FlowNode[]
  edges: Array<{ from: string; to: string; label: string; side?: 'up' | 'down' | 'v' }>
  /** 客户端预览（缺省时浮层「客户端预览」tab 渲染通用占位） */
  clientPreview?: ClientPreview
}

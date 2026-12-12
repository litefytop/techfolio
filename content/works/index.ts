// 后端作品流程数据汇总出口（蓝图 docs/works-data-blueprint.md §2）
// 浮层组件（节点图 + 代码面板）后补时只依赖本文件，按 projectId 取用。

import { PACS_FLOW } from './pacs'
import { LIS_FLOW } from './lis'
import { CHECKUP_FLOW } from './checkup'
import type { ProjectId, WorkFlow } from './types'

/**
 * 已上架的后端流程数据。
 * ops-web / litefy 为 undefined：litefy 走外链无后端流程；ops-web 数据后补。
 */
export const WORK_FLOWS: Record<ProjectId, WorkFlow | undefined> = {
  pacs: PACS_FLOW,
  lis: LIS_FLOW,
  checkup: CHECKUP_FLOW,
  'ops-web': undefined,
  litefy: undefined,
}

export { PACS_FLOW, LIS_FLOW, CHECKUP_FLOW }
export type { CodeSlice, FlowNode, FlowNodeKind, WorkFlow } from './types'

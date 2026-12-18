// 后端作品流程数据汇总出口（蓝图 docs/works-data-blueprint.md §2）
// 浮层组件（节点图 + 代码面板）后补时只依赖本文件，按 projectId 取用。

import { PACS_FLOW } from './pacs'
import { LIS_FLOW } from './lis'
import { CHECKUP_FLOW } from './checkup'
import { OPSWEB_FLOW } from './opsweb'
import { HANDOFF_FLOW } from './handoff'
import type { ProjectId, WorkFlow } from './types'

/**
 * 已上架的后端流程数据。
 * litefy 为 undefined：走外链无后端流程。
 */
export const WORK_FLOWS: Record<ProjectId, WorkFlow | undefined> = {
  pacs: PACS_FLOW,
  lis: LIS_FLOW,
  checkup: CHECKUP_FLOW,
  'ops-web': OPSWEB_FLOW,
  litefy: undefined,
}

// handoff-web 不占 WORK_FLOWS 的主索引（它是 ops-web 详情内的独立第二项目），单独导出。
export { PACS_FLOW, LIS_FLOW, CHECKUP_FLOW, OPSWEB_FLOW, HANDOFF_FLOW }
export type { CodeSlice, FlowNode, FlowNodeKind, WorkFlow } from './types'

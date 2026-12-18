// 后端流程代码分片的构建期高亮（蓝图 docs/works-data-blueprint.md §6）。
// 仅被 server component（app/studio/page.tsx）在构建期调用：Shiki 不进 client bundle，
// 产物是「分片 key → 已高亮 HTML」的静态映射，经 FlowCodeContext 注入 client 浮层。

import { codeToHtml } from 'shiki'
import { WORK_FLOWS, HANDOFF_FLOW } from '@/content/works'

export type FlowCodeHtml = Record<string, string>

/** 分片 key 约定：`${projectId}:${nodeId}#${sliceIndex}`（浮层两端共用） */
export const sliceKey = (projectId: string, nodeId: string, sliceIndex: number): string =>
  `${projectId}:${nodeId}#${sliceIndex}`

/** 构建期把所有作品的代码分片高亮成 HTML。单分片失败降级为纯 <pre>，不阻塞构建。 */
export async function buildFlowCodeHtml(): Promise<FlowCodeHtml> {
  const jobs: Array<{ key: string; code: string; lang: string }> = []
  // 主作品流程 + handoff-web（ops-web 详情内的独立第二项目，不占 WORK_FLOWS 索引）
  const allFlows = [...Object.values(WORK_FLOWS), HANDOFF_FLOW]
  for (const flow of allFlows) {
    if (!flow) continue
    for (const node of flow.nodes) {
      node.slices?.forEach((slice, i) => {
        jobs.push({ key: sliceKey(flow.projectId, node.id, i), code: slice.code, lang: slice.lang })
      })
    }
  }

  const entries = await Promise.all(
    jobs.map(async ({ key, code, lang }) => {
      try {
        return [key, await codeToHtml(code, { lang, theme: 'github-light' })] as const
      } catch {
        return [key, `<pre class="wf-fallback"><code>${escapeHtml(code)}</code></pre>`] as const
      }
    }),
  )
  return Object.fromEntries(entries)
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

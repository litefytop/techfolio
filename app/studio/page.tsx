// 展厅主入口（RSC）：构建期把后端流程的全部代码分片经 Shiki 高亮成 HTML（lib/flow-highlight.ts），
// 经 FlowCodeProvider 注入 client 沙盘——Shiki 只存在于构建期，client bundle 与运行时零请求。
// 沙盘本体（自由视角 + 动态淡墙）见 components/studio/sandbox/。

import { buildFlowCodeHtml } from '@/lib/flow-highlight'
import { FlowCodeProvider } from '@/components/works/FlowCodeContext'
import StudioShell from './StudioShell'

export default async function StudioPage() {
  const flowCodeHtml = await buildFlowCodeHtml()
  return (
    <FlowCodeProvider value={flowCodeHtml}>
      <StudioShell />
    </FlowCodeProvider>
  )
}

'use client'

// 分片高亮 HTML 的注入通道：app/studio/page.tsx（RSC，构建期执行 Shiki）生成，
// StudioShell → 沙盘 → ProjectScreen → WorkFlowDetail 全链路零请求读取。
// 当前选中分片 key 见 lib/flow-highlight.ts 的 sliceKey 约定。

import { createContext, useContext } from 'react'
import type { FlowCodeHtml } from '@/lib/flow-highlight'

const FlowCodeContext = createContext<FlowCodeHtml>({})

export function FlowCodeProvider({
  value,
  children,
}: {
  value: FlowCodeHtml
  children: React.ReactNode
}) {
  return <FlowCodeContext.Provider value={value}>{children}</FlowCodeContext.Provider>
}

export function useFlowCodeHtml(): FlowCodeHtml {
  return useContext(FlowCodeContext)
}

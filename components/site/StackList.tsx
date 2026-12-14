'use client'

import { List } from '@/ui/litefy/skins'
import { STACK_ROWS } from '@/content/shelf'

// List 的 accessor 是函数，不能从服务端组件传进来；
// 这一层 client 包装只负责把数据接成 List 的槽位，页面本身仍是 SSG。

export default function StackList() {
  return (
    <List
      data={STACK_ROWS}
      fields={[{ key: 'label', primary: true }]}
      rowKey={(row) => row.id}
      heading={(row) => row.label}
      description={(row) => row.detail}
      orientation="vertical"
      classNames={{
        // 一行一条：左侧固定宽度类别，右侧工具明细，避免 List 默认卡片的上下留白。
        item: 'py-3',
        content: 'min-w-0 flex-1 flex flex-row flex-wrap items-baseline gap-x-6 gap-y-1',
        heading: 'shrink-0 sm:w-24',
        description: 'm-0 text-sm leading-5',
      }}
    />
  )
}

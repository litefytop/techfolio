// 走廊杂志架（书本浮层）里 iframe 的来源：右页直接内嵌浏览。
// docs = 本站 /notes/ 笔记与手册（作品集自己的文档区，构建期渲染——文档在这里找，不是 litefy.top）；
// ui = Litefy UI 组件库主站（litefy.top，地址走 content/site-config.ts 的 LITEFY_BASE，开发/生产切换见该文件说明）。
// 注意：docs 是同源 iframe，线上 CSP 的 frame-src 已含 'self' 放行（见 public/_headers）。
import { LITEFY_BASE } from './site-config'

export interface MagazineLink {
  title: string
  url: string
}

export const MAGAZINE_LINKS: Record<'docs' | 'ui', MagazineLink> = {
  docs: { title: '笔记手册', url: '/notes/' },
  ui: { title: 'UI 组件库', url: LITEFY_BASE },
}

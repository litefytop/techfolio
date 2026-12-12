// 走廊杂志架（书本浮层）里 iframe 的来源：部署后把 url 换成自己的
// 开发文档站（Markdown 渲染站）与 UI 组件库文档站即可，书本浮层自动加载。
export interface MagazineLink {
  title: string
  url: string
}

export const MAGAZINE_LINKS: Record<'docs' | 'ui', MagazineLink> = {
  docs: { title: '开发文档', url: '' },
  ui: { title: 'UI 组件库', url: '' },
}

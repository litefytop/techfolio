// 交互演示（Lab）展示数据：主页 LAB 入口、/lab 索引与 /lab/[id]/ 单个演示页共用，组件里不硬编码文案。
// 一个算法一个页面：/lab/ 列演示卡，/lab/<id>/ 是该演示的独立展示页（介绍 + iframe 内嵌）。
// 演示本体是零依赖单文件 HTML（public/lab/<id>.html，iframe 同源内嵌即玩，也可全屏打开）；
// 文档不搬家：原理推导仍在 /notes，演示只负责把过程一步一步跑出来。

export interface LabDemo {
  id: string
  no: string
  name: string
  /** 卡片右上角的短分类 */
  kicker: string
  /** 一句话说清演示什么 */
  tagline: string
  /** 演示里值得看的几个点 */
  points: string[]
  tags: string[]
  /** 单文件演示页（public/ 下的静态路径） */
  href: string
  /** 对应的算法文档：直达 /notes/<slug>/ 的具体小节（与演示路由同名，如 /lab/kmp/ ↔ /notes/kmp/） */
  note: { href: string; label: string }
}

/** 单个演示的展示页路径（/lab/<id>/，静态导出后为 /lab/<id>/index.html） */
export function labPageHref(id: string): string {
  return `/lab/${id}/`
}

export function getLabDemo(id: string): LabDemo | undefined {
  return LAB_DEMOS.find((d) => d.id === id)
}

export const LAB_DEMOS: LabDemo[] = [
  {
    id: 'kmp',
    no: '01',
    name: 'KMP 字符串匹配可视化',
    kicker: '字符串算法',
    tagline: '先构建 next（pi）数组，再演示匹配过程：主串指针 i 只前进不回退，失配时 j ← pi[j-1]。',
    points: [
      '两步走：构建 next（pi）数组 → 匹配过程，可随时回退重看',
      '单步 / 自动播放 / 拖进度条，四档倍速',
      '可替换主串与模式串，支持重叠匹配与多组示例',
    ],
    tags: ['前缀函数', 'O(n + m)', '单步 · 播放 · 变速'],
    href: '/lab/kmp.html',
    note: { href: '/notes/kmp/#匹配过程', label: 'KMP 字符串匹配 · 匹配过程' },
  },
  {
    id: 'two-way',
    no: '02',
    name: 'Two-Way 字符串匹配可视化',
    kicker: '字符串算法',
    tagline:
      '先用最大后缀定切点 cutPos 与周期 period，搜索时先向右扫右串、再从右向左扫左串：右串失配小步跳，左扫结束大步跳一个周期。',
    points: [
      '预处理：两个最大后缀候选 → 切点与周期 → 真 / 假分支判定',
      '搜索：窗口 window、扫描位 scanPos、memory 记忆逐步跟踪',
      '支持真分支（有周期）与假分支（无周期）两组示例，单步 / 播放 / 变速',
    ],
    tags: ['最大后缀', '真 / 假分支', 'O(n + m)'],
    href: '/lab/two-way.html',
    note: { href: '/notes/two-way/#4-搜索阶段', label: 'Two-Way 字符串匹配 · 搜索阶段' },
  },
]
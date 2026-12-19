# Hip UI

从 PACS / LIS 临床工作台 demo（`components/works/hip-ui.tsx`、`PacsPreview.tsx`、`LisPreview.tsx`）里抽出的可复用控件。
纯 React + 手写 CSS，**不依赖任何组件库、Tailwind、图标库或外部字体**；只有一个 `styles.css` 和 8 个 TSX 文件。

预览：启动后访问 `/kit`（内部预览路由，未加入主页导航）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `styles.css` | 全部样式（`.hip-*` 类），带 `--hip-*` 主题变量 |
| `button.tsx` | `Button`、`LinkButton` |
| `form.tsx` | `Field`、`Input`、`Textarea`、`Select`、`SearchInput`、`Checkbox` |
| `controls.tsx` | `Segmented`、`Tabs`、`Slider`、`NumberStepper` |
| `pagination.tsx` | `Pagination` |
| `tables.tsx` | `Table`、`TableEmpty`、`DataTable`（列配置驱动） |
| `overlay.tsx` | `Dialog`（Portal）、`useToast`、`DropdownMenu` |
| `surface.tsx` | `Card`、`Toolbar`、`ToolbarSpacer`、`FilterBar`、`Count`、`Hint`、`Empty`、`Tag` |
| `cx.ts` | 极简 className 拼接 |
| `index.ts` | 统一导出 |

## 用法

```tsx
// app/xxx/layout.tsx 或页面入口引一次样式
import '@/ui/hip/styles.css'

// 业务组件里按需引入
import { Button, DataTable, Field, Input, Tag, useToast } from '@/ui/hip'

const [toast, showToast] = useToast()

<Field label="患者姓名" required>
  <Input value={name} onChange={(e) => setName(e.target.value)} />
</Field>
<Button onClick={() => showToast('已保存（演示）')}>保存</Button>
{toast}
```

想连同 demo 的字体 / 字号基线一起拿，给容器加 `className="hip-ui"`（只设字体、字号与文字色，不影响布局）。

## 主题变量

变量定义在 `:where(:root)` 上（零优先级，任何 `.hip-ui` 或内联 `style` 都能覆盖）：

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `--hip-oc` | `#5b6cff` | 强调色种子；主按钮、聚焦环、选中行、文字链都由它 `color-mix` 派生 |
| `--hip-line` | `#e4e8ef` | 描边 / 分隔线 |
| `--hip-ink` | `#22314d` | 正文文字 |
| `--hip-ink-strong` | `#1e293b` | 标题、分段选中、Toast 底色 |
| `--hip-ink-soft` | `#41506e` | 次级文字 / 图标 |
| `--hip-muted` | `#8a94a8` | 标签、表头、提示小字 |
| `--hip-surface` | `#ffffff` | 卡片 / 输入框底色 |
| `--hip-danger` | `#dc2626` | 危险按钮与删除文字链 |

例：`<div style={{ '--hip-oc': '#0d9488' }}>…</div>` 即可局部换主题色（`/kit` 右上角的色块就是这个）。

## 与 Litefy UI 的对照（评估替换用）

| Hip UI | 可对照的 Litefy 同类组件 | 说明 |
| --- | --- | --- |
| `Button` / `LinkButton` | `Button` / `buttonVariants` | 紧凑后台密度：常规高约 28px、`sm` 约 24px；Litefy 以 44px 触控为硬约束，换之前先确认使用场景 |
| `Field` + `Input` / `Select` / `Textarea` / `SearchInput` / `Checkbox` | `Input` / `Select` / `Textarea` / `Checkbox` / 字段壳 | 8px 圆角 + 1px 描边，聚焦 2px `outline`；`Select` 是原生 select 套皮肤，没有自绘下拉面板 |
| `Segmented` | `Segmented` | 实心深色选中态 |
| `Tabs` | `Tabs` | 浅灰底 + 白色胶囊，仅渲染页签条，内容区自己放 |
| `Slider` / `NumberStepper` | `Slider` / `NumberStepper` | 原生 range + 自绘 −/+ 步进器 |
| `Tag` | Badge / 标签类（本作品集目前用 `chip` 工具类） | 六档语义色：info / ok / warn / danger / mute / primary |
| `Table` / `TableEmpty` / `DataTable` | `List` / 表格类组件 | 白底描边圆角 + 浅灰表头 + 虚线行分隔 + hover 浅灰；`DataTable` 用列配置驱动，支持空态、行点击、选中高亮 |
| `Pagination` | `Pagination` | 左侧摘要 + 每页条数 + `‹ n / N ›` |
| `Dialog` | `Dialog` | Portal 到 body、`fixed` 遮罩、Esc / 遮罩 / × 关闭、打开时锁背景滚动 |
| `DropdownMenu` | `DropdownMenu` / `Menu` | 触发器按钮 + 浮层面板，点空白 / Esc 收起 |
| `useToast` | Toast / Sonner 类 | 返回 `[节点, show]`，固定底部居中，3.2 秒消失 |
| `Card` / `Toolbar` / `FilterBar` | `Card` / 操作条 | `Card` 可带标题与右上角 `extra`；`Toolbar` 自动折行 + `ToolbarSpacer` 两端对齐 |

## 已知边界

- **仅浅色**：没有暗色主题；要接入 Litefy 的夜档需另加一组 `[data-theme]` 或 `.dark` 变量映射。
- **无外部资源**：图标全部是组件内联 SVG 或由调用方传入 `children`（例如 `<Button><PlusIcon />新建</Button>`），不引 `@tabler/icons-react`。
- **与 demo 的关系**：本轮没有改动 `components/works/*` 与 `app/globals.css`；`styles.css` 的取值就是从 globals.css 的 `.hip-*` 规则抄出来并变量化的（`Dialog` 的遮罩由 demo 的 `absolute` 改成了 `fixed` + Portal 以便通用）。如果确定替换 Litefy，可再把 demo 改为直接引用 `ui/hip` 去重。
- **类名前缀**：与 demo 共用 `hip-` 前缀，单独在 `/kit` 路由加载互不干扰；不要在同一页面同时加载 `app/globals.css` 与 `ui/hip/styles.css`（`.hip-modal-root` / `.hip-toast` 的定位方式不同）。
- 服务器渲染：`Dialog` 首次渲染返回 `null`、挂载后再 Portal，`useToast` 的节点是普通 `<p>`，静态导出（`output: export`）下可直接构建。
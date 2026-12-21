# Navigation and disclosure

## Tabs

- `options` drive the tabs (`value` / `label` / `content`); `variant` defaults to `line`.
- `button` renders each tab as a block button; `card` renders a card whose active tab meets its panel with no seam.
- `orientation="vertical"` puts the trigger bar in a left column beside the panel (the section rail of `settings-dialog` / `settings-panels`), not above it.
- Each tab's `disabled` natively disables its trigger and is skipped by arrow keys.

## Breadcrumb

- Renders `items` in order; the last entry is the current page.

## Pagination

- A fully controlled view component; pair it with `usePagination` for the state.
- Two rows, one alignment rule: the first row is the status bar (`statusBar`), reporting the selectable list's state — total rows, selected count, composed from plain `<span>`s — spanning the full width with its items aligned to the start (left). The second row is the pagination bar, aligned to the end (right): the page-size selector comes first, then the jump-to cluster (previous, page input + `of N`, next) in the same row. Do not hand-write a separate strip above `Pagination` — pass `statusBar` and the component keeps both rows in one bar.
- The page-size selector (`pageSizeLabel` + `pageSizeOptions` select + `pageSize` / `onPageSizeChange`, label defaults to `"Page size"`; pass `pageSizeLabel={null}` to hide it) and the jump-to cluster are joined by a gap (`gap-x-2`), never pushed apart: no `justify-between`, no `ml-auto` or grow spacer between them — the whole second row sits at the end edge as one cluster. Inside the cluster the actions keep `gap-x-1.5`.
- Without `statusBar` the bar is the pagination row alone, still aligned to the end. Pass `statusBar` only when the list has state worth reporting.
- The bar runs on a 32px dense tier via local control-size token overrides; all controls in the bar are square-cornered (`rounded-none`); the action cluster keeps only previous / next ghost icon buttons, and the current page is a compact bordered square input followed by `of total` (`x of total`), so any page is reached by typing its number.
- `summary` is an optional inline slot between the selector and the actions; normal usage leaves it empty (the range reads from `x of total`). `PaginationPages` is a standalone low-level part, not rendered by `Pagination`.

## Pager

- A fully controlled page container that needs an explicit width and height; touch dragging is on by default.
- Clipping, the positioned viewport, adjacent layers and the slide transition live in the skeleton's inline styles, so paging works even with no Pager CSS in the scheme.
- Duration comes only from the `--litefy-pager-duration` token; a per-instance step goes on the root or any ancestor as `data-duration="sm | md | lg"`.

## Steps

- Fully controlled: clicking a step fires `onChange`, and `maxIndex` locks future steps.
- Vertical steps carry their own content: `content` renders only in the current step, and the footer navigation is composed by the caller.
- A horizontal paged wizard is Steps + Pager: Steps indicates, Pager slides, the host state holds visited locks and footer buttons.

## Toc

- Data-driven: pass the heading element `id` (matching `document.getElementById`), its copy and its level.

## FloatingToc

- Composition, not a controller: the root owns only the open state, `Bar` / `Item` receive `active` and `level` from outside, and entries are plain buttons that do not jump.

## Sidebar

- Renders as an `<aside>` collapsible container; uncontrolled by default, controlled with `open` + `onOpenChange`.

## TreeList

- Always-visible hierarchical navigation: pass `items` and every group heading and child row renders open, with no collapse state, no chevron and no expand/collapse keys. Use it for persistent sidebars and docs navigation whose groups should never fold.
- A node with `children` becomes a static group heading followed by its nested list; leaves are links when `href` is set, otherwise buttons calling `onValueChange(value)`. `value` marks the current leaf (`data-active`, and `aria-current="page"` on links).
- For a collapsible tree with expand state, chevrons and arrow-key traversal, use `Tree` instead.

## ConversationItem

- One row of a conversation history or selectable sidebar list: an `<li>` whose main area is a native button — render it inside a `<ul>`.
- `title` with optional `time` at the end of the title row, optional single-line `description`, and an optional `action` slot for a trailing icon button (rename, more actions); the action is a sibling of the main button, never nested.
- `current` marks the current row (`aria-current="true"`, start marker bar, brand ink); non-current rows take the accent hover pair. `disabled` disables the main button and `onSelect` only — disable any control passed in `action` yourself.

## Separator

- A line, or a line–text–line divider; vertical spacing comes from `gap`.

## Collapse

- Single disclosure panel: clicking the trigger row expands or collapses the content.
- `variant` defaults to `bordered` (card frame); `borderless` keeps only the trigger row and body. `direction="up"` expands above the trigger.
- `disabled` keeps the current open state, blocks only the trigger, and leaves panel content interactive.
- Choose one: Disclosure (native `<details>`, no animation, not controllable) or Collapse (controlled, height animation).

## CollapseGroup

- Data-driven panel group; each panel expands independently by default.
- `accordion` makes it exclusive — at most one panel open, clicking an open one closes it, and `activeKeys` becomes `string`.
- `disabled` disables the group while keeping open panels, and content stays interactive.

## Disclosure

- Native `<details>` disclosure; opening, closing and exclusivity belong to the browser, so there is no animation and no controlled mode.
- `variant` defaults to `bordered`, `borderless` is a plain text trigger; `direction="up"` expands above the trigger.
- `DisclosureGroup` is data-driven with independent panels; group `accordion` needs a shared native `name` and degrades to independent panels on old browsers (Chrome 126+, Safari 17.2+, Firefox 130+).

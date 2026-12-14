# Navigation and disclosure

## Tabs

- `options` drive the tabs (`value` / `label` / `content`); `variant` defaults to `line`.
- `button` renders each tab as a block button; `card` renders a card whose active tab meets its panel with no seam.
- `orientation="vertical"` stacks the trigger bar above the panel.
- Each tab's `disabled` natively disables its trigger and is skipped by arrow keys.

## Breadcrumb

- Renders `items` in order; the last entry is the current page.

## PageNav

- Two forms: `previous` / `next` buttons for a page foot, and `items` as inline text links inside a page. Navigation is handed back through `onNavigate`.

## Pagination

- A fully controlled view component; pair it with `usePagination` for the state.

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

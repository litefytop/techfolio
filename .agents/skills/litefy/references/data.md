# Data display

## List

- Static multi-record lists: `data` + `fields`, with the optional slots `media` / `meta` / `heading` / `description` / `footer` / `time` fixed in position by `List` — never hand-write a thumbnail column, row wrapper or card grid.
- `orientation` defaults to `horizontal` (thumbnail beside stacked text); `vertical` stacks, `auto` follows the 640px container width.
- `card` gives every entry its own card face; without it all entries share one container separated by hairlines.
- Static records (articles, releases, notifications, setting rows, feature lists) belong here; a keyboard selection list is ListBox; shared-header sorting or batch selection is Table / DataTable.
- The primary field's `render` can return an `<a className="underline underline-offset-4">` for file links and article titles.

## Table

- A page that contains a table is not width-limited, even when the rest of the page is prose: the page container runs full width and never takes the `max-w-[40em]` reading measure (see `usage.md`, Page Width).
- Fills the host width (`w-full min-w-0`) and should fit without horizontal scrolling at desktop widths — the same rules apply to DataTable: share width with column `span` weights, use fixed `width` sparingly and keep the column sum inside the container, send long free-text columns through `collapse` (single-line `Ellipsis` with the full-text popover) or cap them with `maxWidth`, and let secondary cells wrap or shorten. The frame's horizontal scroll is a narrow-viewport fallback, not the default table shape.
- Presentation only: no sorting, no column filters, no toolbar, no selection column — those belong to DataTable.
- `caption` is for a read-only table that stands alone; interactive data tables omit it.
- `zebra` stays correct under virtual scrolling.
- `virtual` renders only the visible window and `rowHeight` must match the real row pitch (default 45 = 44px row + 1px divider); keep rows single-line. `collapse: true` columns ride `Ellipsis`: one-line truncation with a trailing "View full text" trigger that opens the full text in a popover — row height never changes, so it combines with `virtual`. `bodyHeight` caps the body scroll viewport in px and drives the virtual visible window; without it the skin's default cap applies.

## Ellipsis

- Single-line truncation with a trailing trigger: the text stays plain when it fits; when it overflows, the trigger (`label`, default `View full text`) appears.
- `mode="popover"` (default) opens the full original in a floating panel (selectable, scrollable, Esc / outside click closes) without changing row height. `mode="inline"` expands the full text in place (`collapseLabel`, default `Show less`, collapses it again) and grows the host height — avoid inline inside `virtual` tables.
- Click, never hover: do not replace the trigger with a `title` tooltip or scroll-on-hover marquee — `Ellipsis` is the visible alternative when long cell content is truncated.
- `open` / `defaultOpen` / `onOpenChange` control the panel open state (popover) or expanded state (inline); `alignX` defaults to `start`, `placement` overrides the floating position (popover only).
- Slots `root` / `content` / `trigger` / `panel` / `body` via `classNames` / `styles`; the root inherits color and font size from its host, so a colored row hover passes through to both text and trigger.

## DataTable

- `data` + `columns`; `sortable` puts a sort button on the column and `filterable` exposes the funnel — mount `DataTableFilter` on the `filter` slot rather than hand-building filter rows.
- There is one sort state machine, not a local/remote pair: `sort` + `onSortChange` drive both modes; `remoteSort: true` skips the built-in local sorting and hands the state to the host, whose fetched data arrives already sorted (same shape as `remoteFilters`). Debounce the refetch on your side if needed.
- Toolbar filter controls stay on a single row: let overflow scroll horizontally instead of wrapping — stacked toolbar rows eat into the table's content height.

## DataTableFilter

- Mounts on DataTable's `filter` slot; columns only show the funnel when `filterable: true`.
- The panel keeps its own draft: opening replays the applied rules, `Reset` clears the draft, and only `Apply` writes back through `onFiltersChange`.
- One panel answers all four column types: enum search + checkboxes, numeric condition rows, the date range picker, and text multi-value retrieval. There is no sub-feature switching — every column type is always available.

## Timeline

- Presentation only, `items` define the entries, and the connector stops at the last entry.
- `marker` replaces the default marker (usually an icon); `orientation="horizontal"` lays it out sideways.

## Chat

- Controlled message stream: `chats` plus role metadata renders avatar, name row (name and optional `time`), bubble and action bar; waiting shows typing dots, failures take the semantic color.
- Put a timestamp on `ChatMessage.time`; it sits beside the name in muted text and the slot stays empty when unset.

## ThoughtLine

- The thinking row of an AI answer: the wave runs with the copy, the stopwatch ticks, and when it ends the wave freezes into a check with steps folded into the row.

## LatticeLoader

- The library's inline busy indicator for AI tasks: rotating arcs mean running, the verb and stopwatch share the row, and it freezes into a check or cross.
- Same role as a spinner — ThoughtLine's thinking wave is driven by it.

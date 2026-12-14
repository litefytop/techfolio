# Data display

## List

- Static multi-record lists: `data` + `fields`, with the optional slots `media` / `meta` / `heading` / `description` / `footer` / `time` fixed in position by `List` — never hand-write a thumbnail column, row wrapper or card grid.
- `orientation` defaults to `horizontal` (thumbnail beside stacked text); `vertical` stacks, `auto` follows the 640px container width.
- `card` gives every entry its own card face; without it all entries share one container separated by hairlines.
- Static records (articles, releases, notifications, setting rows, feature lists) belong here; a keyboard selection list is ListBox; shared-header sorting or batch selection is Table / DataTable.
- The primary field's `render` can return an `<a className="underline underline-offset-4">` for file links and article titles.

## Table

- Presentation only: no sorting, no column filters, no toolbar, no selection column — those belong to DataTable.
- `caption` is for a read-only table that stands alone; interactive data tables omit it.
- `zebra` stays correct under virtual scrolling.
- `virtual` renders only the visible window and `rowHeight` must match the real row pitch (default 45 = 44px row + 1px divider); keep rows single-line. `collapse: true` columns truncate to one line and expand on click — which changes row height, so never combine with `virtual`.

## DataTable

- `data` + `columns`; `sortable` puts a sort button on the column, `filterable` exposes the funnel, and `toolbarExtra` hosts a hand-built filter bar when columns are set `filterable: false`.

## DataTableFilter

- Mounts on DataTable's `filter` slot; columns only show the funnel when `filterable: true`.
- The panel keeps its own draft: opening replays the applied rules, `Reset` clears the draft, and only `Apply` writes back through `onFiltersChange`.
- `DataTableFilterFull` ships the enumeration picker plus date and text retrieval; the core panel alone is enumeration + numeric condition rows.
- To pick sub-capabilities yourself call `createDataTableFilter({ date: DataTableFilterDateSlot })` once at module level. A column type without its capability degrades to enumeration.

## Timeline

- Presentation only, `items` define the entries, and the connector stops at the last entry.
- `marker` replaces the default marker (usually an icon); `orientation="horizontal"` lays it out sideways.

## Chat

- Controlled message stream: `chats` plus role metadata renders avatar, name, bubble and action bar; waiting shows typing dots, failures take the semantic color.

## ThoughtLine

- The thinking row of an AI answer: the wave runs with the copy, the stopwatch ticks, and when it ends the wave freezes into a check with steps folded into the row.

## LatticeLoader

- The library's inline busy indicator for AI tasks: rotating arcs mean running, the verb and stopwatch share the row, and it freezes into a check or cross.
- Same role as a spinner — ThoughtLine's thinking wave is driven by it.

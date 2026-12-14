# Actions

## Button

- The single entry for triggered actions. `variant` defaults to `primary`.
- `primary` carries priority (submit, confirm); `destructive` marks high-risk actions only; `outline` is for standalone spots (topbar, sidebar, toolbar); `text` sits inline with copy (table row actions, pagination).
- `size="compact"` is the 28px row for table toolbars and dense panels. Do not shrink buttons with arbitrary heights.
- `icon` and `status` render a two-cell grid (icon slot + label). Icon-only means no `children` and requires `aria-label`.
- Disabled uses native `disabled` or `aria-disabled`; the component swaps to its own disabled strings — never add `opacity-50` yourself.
- A link that looks like a button uses `buttonVariants`; never nest `Button` inside `Link`.

## Toggle / ToggleGroup

- `ToggleGroup` is the multi-select group of icon buttons; a single `Toggle` is one independent on/off control.
- `variant` defaults to `capsule` (a segmented bar); `borderless` drops the shell and lets items size to content.
- Items are icon buttons. Visible text labels read as a radio/checkbox list — that semantic belongs to Radio or Checkbox, not Toggle.
- Icon-only items need `aria-label` through `attrs`.

## Segment

- Data-driven segmented control for one exclusive choice; `options` carry `value` / `label`.
- `variant` defaults to `bordered`; `borderless` removes the shell.
- Use it for tab-like switching of views at any option count — do not fall back to Select when the options exceed three.
- Group-level and option-level `disabled` both disable natively.

## ChipGroup

- Renders a row of labels and collapses the overflow; `renderMore(hidden)` builds the collapsed set yourself.
- Chip shape and color come from the shared `chip` class; the group ships surface-colored, and a full recolor goes through `classNames.chip` as a paired string.
- `chip` carries `text-xs`; a clickable label is a text button wearing `chip`, not a raised button.

## Menu

- Renders a menu in the document flow; `items` drive the entries, container styling stays with the caller.
- Per-item `disabled` blocks selection and submenu opening and is skipped by keyboard navigation.

## NavBar

- One row of links plus a dropdown that holds the entries which no longer fit the given width.

## SwipeActions

- Row-level swipe action: the pointer gesture slides physically, crossing the commit point commits, and the row leaves through `onCommit`.
- `disabled` cuts the gesture, the keyboard path and the commit.

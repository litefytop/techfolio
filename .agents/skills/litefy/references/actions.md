# Actions

## Button

- The single entry for triggered actions. `variant` defaults to `primary`.
- `primary` carries priority (submit, confirm); `destructive` marks high-risk actions only; `outline` is for standalone spots (topbar, sidebar, toolbar); `text` sits inline with copy (table row actions, pagination).
- Buttons are one height (the 44px control token); there is no compact or dense button tier, and panel-internal buttons keep the same 44px height as everything else. Do not shrink buttons with arbitrary heights.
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
- DO NOT default to a flat item list. Flat `[{ label }, …]` is the degenerate form, allowed only for 2–3 trivial entries; any menu with a subject, a section or a workflow is built structured, in this order:
  1. Group by concern with `{ group, items }` — group labels and boundary lines come free; an untitled group (`{ items }` without `group`) renders the separator line only, which is where a danger section goes.
  2. Lead rows with `icon` (a library icon, the size-4 box) and put key hints in `shortcut` — image content (an avatar, a workspace glyph) rides the `icon` slot or the `header`, never inside the label text.
  3. Give the menu a `header` when it has an identity: the avatar image and the name/email lines live there as a non-interactive card that keyboard navigation skips. Do not create a separate "user card" component, and do not fake it with a disabled first item.
  4. Mark exit / delete rows `destructive: true` as the last, untitled group.
- DO NOT give destructive rows a red background, and do not write `text-destructive` either: `destructive` is the background color of the pair (a light red that fails contrast as text), and `destructive-fg` is the foreground reserved for text sitting on that background (confirm dialogs, callouts). Text on a row has no destructive background under it, so it uses the standalone foreground tier — `destructive: true` already renders `text-destructive-independent` (hover/active keep the shared accent background).
- Header content owns horizontal alignment only — `px-2` to line the avatar up with the trigger cell. The skin owns the header slot's vertical padding (`p-1`); do not stack vertical paddings on top of it.
- Watch the panel height budget: rows are 44px hit rows and the panel caps at `max-h-96` (384px). A header card + two labeled groups + about five rows is the practical ceiling — past it the panel really scrolls, and every padding layer stacked on top (skin header slot, content, shell) counts against the cap. A "scrollbar with nothing to scroll" means a few pixels leaked past the cap, almost always a doubled padding layer.

## NavBar

- One row of links plus a dropdown that holds the entries which no longer fit the given width.

## SwipeActions

- Row-level swipe action: the pointer gesture slides physically, crossing the commit point commits, and the row leaves through `onCommit`.
- `disabled` cuts the gesture, the keyboard path and the commit.

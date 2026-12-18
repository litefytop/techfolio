# Overlays

Placement rule first: document flow is the default. A modal interrupts a task the user must finish or abandon (destructive confirm, login, command palette); a popover is for controls in persistent compact chrome that apply immediately and globally. "Many options" is never a reason to open a modal.

## Dialog

- Base modal with a built-in focus scope, `Esc` to close and an inert background.
- Imperative methods `dialog.success` / `.error` / `.warning` / `.info` create and destroy their own instances — use them for short confirmations instead of composing a Dialog in the page.

## Drawer

- Slides in from the right by default; without `drag` there is no drag handle.
- `drag` adds the edge handle and resizes the drawer — handle and sizing are built in, no extra wiring.

## Popover

- The base part: `trigger` opens a panel whose content is entirely yours. It is not a menu.

## Tooltip

- Basic hint on hover or focus. Text-only hints, no interactive content inside.

## DropdownMenu

- Popover + Menu composition; the CLI resolves the dependency on install.
- The compact-chrome pattern: one trigger holding a cluster of settings (appearance, motion, palette) instead of spreading them across the bar.
- Anchor menus open beside the trigger, not under it: pass `placement` (`{ side: "right", align: "end" }` for a sidebar user cell, `{ side: "top", align: "end" }` for a footer cell) and keep the trigger the whole cell with a trailing more icon; `placement.side` / `align` override the `alignX` preset.
- Identity menus compose through the Menu primitive, not a dedicated card component: `header` holds the avatar/name/email card, `items` carry grouped icon rows, and the exit entry is a `destructive` item in an untitled group. The same menu serves the expanded sidebar cell and the collapsed topbar avatar; the build rules (destructive face, header padding split, panel height budget) live in actions.md § Menu.

## ContextMenu

- Mount `<ContextMenuHost />` once and spread `useContextMenuTrigger()` props on the trigger area; right click or long press opens the menu.

## Command

- Dialog-style command palette: typing filters the list and `Enter` runs the hit command and closes the panel.
- `onKeywordChange` is IME-safe: it stays quiet while composition is in progress and fires once with the final text when the composition ends — remote search hosts get no partial pinyin queries (Combobox shares the same guard).
- `disabled` only blocks the button that opens the panel; entries inside keep their own behavior.

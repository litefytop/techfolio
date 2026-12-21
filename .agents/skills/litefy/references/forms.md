# Forms and fields

Field shell: controls that take `label` / `description` / `error` render their own field shell (label floating into the upper border notch, description below, plus an error row; `invalid` marks the frame) — never hand-write that shell, and never pair an external label, helper text or error line beside the control unless the developer explicitly asks for a custom layout. `labelPlacement="top"` moves the same owned label above the frame (for filter bars and query rows; `placeholder` passes through then) while the error row stays inside the frame, so nothing below shifts. Validation is not a control prop: wrap the control in `FormField` and spread its two plain props, `{ invalid, error }`; the two props can also be passed directly to show the built-in error state.

## Form

- Compose `Form` + `FormSubmit`; each field is `<FormField name="x" validate={…}>{(field) => <Input name="x" label="…" {...field} />}</FormField>`, and validation gates on submit.
- `Form` owns only the grid and the submit gate, not label placement.
- `columns` lays the fields out multi-column on the 20rem lane; field rows, controls and the submit button share that lane and align. `<form>` is `w-full`; width comes from the column track.
- `header` / `footer` sit outside the grid and are centered by default.

## Field

- The shared field shell behind every field control: label and prefix/suffix slots hug the value zone, the error row and description sit under it.
- Prefix/suffix slots (including `leading` / `trailing` and built-in affix actions such as the password toggle, date-picker clear and filter-combobox buttons) carry no hover feedback: nothing inside an affix slot uses `hover:` styling — only pointer cursor and focus.
- With no prefix the label sits on the value line as the empty-state copy and floats up on focus or value; with a prefix it floats immediately. Under `labelPlacement="top"` the label sits above the frame, never floats, and the control keeps its `placeholder`.
- Controls import only this layer; the field shell knows nothing about forms.

## Input

- Text input with before/after slots.
- `type` whitelist is deliberate: `text | email | url | tel | search`. Password fields are `password`, one-time codes are `input-otp`, numeric input is `number-field` — never hand-write them.
- There is no per-component size tier: controls read the shared control token (36px desktop, 44px coarse), and floating panels carry the shared `.density-compact` scope (32px desktop, 44px coarse) — panel skins never hard-code pixel heights per part. Put `density-compact` on a container when its contents should be denser, and `density-regular` on a wrapper inside a compact container when its contents should return to the standard tier; never override one control's height.
- A prefix keeps the label permanently floated.

## Textarea

- Multi-line text input; the label links through `htmlFor`.
- Block-level control: it fills its container (`w-full min-w-0`) with no 20rem field cap; narrow it through `className` when the measure needs limiting.
- The empty-state copy is the label resting on the value line — there is no separate placeholder. Combine with `description` and an error row for the full field.

## Password

- Password input with a visibility toggle; `Ctrl` toggles it too.
- `disabled` disables both the input and the toggle, and stops the keyboard shortcut.

## InputOTP

- One-time code input with auto-advance, backspace retreat, arrow navigation and paste.
- `onComplete` fires once the value reaches `length` — no confirm button. A failed validation clears the value so the next fill fires again.
- Mask mode renders the cells as password input for PIN codes.

## NumberField

- Bare use is a plain numeric input over native `type=number`; the steppers, wheel and arrow keys belong to the browser. Prefix/suffix work as in Input.
- `label` / `description` assemble the field; wrap it in `FormField` for validation; a prefix makes the label float.
- Inline quantity plus/minus with no label slot is `number-stepper`, not this.

## NumberStepper

- A three-cell shell with minus/plus buttons; it does not enter the field mechanism — use NumberField when the control needs a field shell.
- `disabled` disables the input zone and both buttons; at `min` / `max` the matching button disables on its own.

## Select

- Popover + listbox selection showing the selected option in the trigger; `options` are flat or grouped.
- Use it for a long list of unrelated values in a form. Form choices among a few values are `radio` (or `switch` when the choice is a boolean preference); tab-like switching of views is `segment` / `toggle` at any count.
- `DropdownSelect` swaps the trigger for a plain text button with no suffix chevron and no reserved room on its right (value always visible, panel widens with content) — the trigger for topbars and sidebars. For any narrow selector (a 4rem table column, a compact toolbar slot, a tight sidebar switcher) this is the picker to use, never a squeezed `Select`: the field form keeps its suffix reserve so a tight width cannot show the value in full, and its panel matches the trigger width, where the bottom keyboard-hint footer has to wrap line by line; the DropdownSelect panel keeps a `min-w-40` floor and widens with content.
- Both forms pin the keyboard-hint footer at the panel bottom, outside the scrolling list: it never scrolls with the options and wraps when space runs out. Keep `Select` at widths where its field label, value and chevron fit; do not narrow it just to fit a cell.
- `disabled` natively disables the trigger, force-closes the controlled panel, and blocks opening, selecting and keyboard handling.

## NativeSelect

- Same `options` API over the platform dropdown; day/night follows the scheme's `color-scheme`.
- Tool and utility surfaces prefer this part; forms and branded panels use `Select`.

## Combobox

- Typing filters local options (case- and space-insensitive) while focus stays in the input.
- `label` is the empty-state copy; the input does not pass a placeholder through.
- Large or remote option sets pass `fetcher` instead of `options`; when both exist `fetcher` wins.

## MultiSelect

- Popover + listbox multi-selection; `options` support groups, `label` / `description` assemble the field; wrap it in `FormField` for validation.
- Group `disabled` natively disables the trigger and blocks opening; option `disabled` blocks clicks and keyboard toggles in JavaScript.

## MultiCombobox

- The trigger is a plain field-face button like MultiSelect's: `Selected (n)`, or `texts.triggerPlaceholder` when empty; the panel opens through Popover and drops focus into the search input.
- The selected section is one horizontally scrolling chip row (control-height chips, long values truncate at `max-w-40`); delete one at its row (or `Backspace` on an empty input), `Clear` empties all, and picking keeps the panel open.
- `options` are static candidates matched by containment; a remote source passes `fetcher({ keyword, page, size })`, which debounces 300ms and pages on scroll.
- The candidate viewport keeps a fixed height: short lists leave whitespace instead of shrinking, and the panel geometry stays put while picking or deleting, so chip-removal clicks never drift.
- A typed value that matches no candidate becomes a free value on Enter.
- Built from atomic parts (ComboboxRoot-style): trigger content `MultiComboboxSummary` / `MultiComboboxChevron`, panel parts `MultiComboboxRoot` / `MultiComboboxSearch` / `MultiComboboxList` / `MultiComboboxHints` / `MultiComboboxSelected` / `MultiComboboxChip`, with the state kernel `useMultiCombobox` shipped in the same module as the parts. Hosts owning their own trigger (like a filter panel) assemble the same parts + kernel in their own `Popover` — there is no embeddable `MultiComboboxPanel` component.

## FilterCombobox

- Collapsed it shows only the condition count; opening the panel edits rules as one token stream (column, operator, value).
- Language at runtime is swapped by replacing the `texts` object; there is no i18n runtime inside.

## Cascader

- Pass tree data as `tree`; clicking a level opens its panel, clicking a leaf completes the choice.
- `label` is the empty-state copy (there is no placeholder) and floats into the border notch; `description` sits below; wrap it in `FormField` for validation.
- `disabled` natively disables every breadcrumb trigger, marks the root `aria-disabled`, and stops selection, expansion and keys.

## DatePicker

- Button trigger plus a single calendar panel; values are native `Date`, no date library. No placeholder — `label` on the value line is the empty state.
- `mode="range"` reuses one panel: first click sets the start, hover previews the band, second click commits (a date earlier than the start becomes the new start; start may equal end). Reopening with a start but no end continues from the end; `Esc` keeps the start. Once the range has a value, the clear button replaces the calendar icon at the right end instead of sitting beside it; clearing leaves the panel state unchanged.
- `presets` adds a vertical shortcut column; the matching preset is bolded with a check, and the date math stays with the caller.

## DateTimePicker

- Full date + time picker in one field (`value` is a native `Date`); the trigger shows 24-hour `YYYY-MM-DD HH:mm`. `label` carries the empty state — there is no placeholder.
- Date and time are one flow: picking a date commits at the current time (defaults to 00:00) and keeps the panel open; picking an hour or minute commits immediately as well. Picking a time before any date uses today as the date.
- `minuteStep` shrinks the minute column (default 1); `hourLabel` / `minuteLabel` rename and localize both the column headers and their accessible names; `isDateDisabled` restricts selectable dates. The hour and minute columns are narrow strips six option rows tall (matching the calendar weeks), with their headers aligned to the calendar weekday row and scrolling inside themselves.
- Once a value exists, the clear button replaces the calendar icon at the right end; `Backspace` also clears, and clearing calls `onValueChange(null)`.
- `toDicomDateTime(date)` returns the local wall time as the 14-digit DICOM DT string `YYYYMMDDHHMMSS` (no fraction or offset; values committed by the picker have `00` seconds). Use it when filling DICOM worklist fields; parse DICOM strings in the caller.
- For date-only choices use DatePicker; the picker has no range mode — use two fields for a start / end pair.

## Calendar

- `isDateDisabled` restricts selectable dates; restricted dates stay visible and disabled, with the same cell size.
- Disabled cells cannot be focused or selected and carry no hover or active styling.

## Checkbox

- `CheckboxGroup` renders grouped checkboxes from `options`; a single `Checkbox` is an independent toggle with controlled / uncontrolled and indeterminate states.
- `lineThrough` strikes the label when checked (a done-list turns it on through `common.lineThrough`).

## CheckListBox

- Row-style checklist of native checkboxes (one `CheckboxGroup` underneath): `options` configure each row, `value` is the controlled set.
- `bare` drops the frame for embedding the value list inside a floating layer.

## Radio

- Single radio or a group; group-level and option-level `disabled` both disable natively.

## Switch

- Boolean preference with two states; the label explains the setting, or an icon-only switch carries `aria-label`.
- `disabled` disables the underlying checkbox and swaps label, track, thumb and input to their disabled strings.

## Slider

- A div-based slider with label, track and value on one row; `hideValue` drops the readout.
- Vertical requires an explicit `orientation="vertical"`; vertical renders no `label`, so name it with `aria-label` plus an outside icon.
- `data-variant="cell"` is the thick-track cell where the whole row drags.
- `disabled` marks the root `aria-disabled`, disables the thumb button and cuts pointer and keyboard handling.

## ColorSwatch

- Single-select swatch group; `color` takes any CSS color, and `title` shows the color name on hover.
- `disabled` natively disables the buttons and arrow keys skip them.
- Color choice inside compact chrome uses this, not a Select of color names.

## CardSelect

- Selectable cards; `CardSelect` renders title and description and works controlled or uncontrolled.
- `CardSelectGroup` is the radio group (native radio semantics, shared `name` for arrow navigation); `mode="multiple"` switches to native checkboxes with a `string[]` value.
- `indicator={false}` hides the indicator; selection then shows only through the card face.

## Upload

- Selection and local validation only — it never sends a request.
- `multiple` defaults to `false` with a total of one: a valid file replaces the old one (the old uid arrives in `onFileRemove`), and a multi-file drop keeps the first.
- `multiple` accepts them all, `maxCount` caps the total.

## Transfer

- Two panels: `dataSource` holds all entries, `value` holds the target panel; each panel header starts with a select-all checkbox.
- Per-item `disabled` disables its checkbox; select-all covers only enabled entries. The move buttons disable per side by selection; a panel with nothing selectable disables its select-all too.
- `showMoveLabels` gives the move buttons icon plus visible text instead of the square icon-only form.

## Tree

- `items` drive the tree, `children` marks a folder; `value` marks the current row.
- Per-node `disabled` applies: folder and leaf buttons disable natively; link leaves drop `href`, mark `aria-disabled` and block clicks.

## ListBox

- The keyboard selection list used inside pickers (Select, Combobox, Command, Cascader); dense panels reuse its row classes instead of a size prop.
- `items` + `renderItem`; never lay out static content with it, and never call a static list a ListBox.

## PromptBar

- AI chat input that pairs with `Chat` (message list); auto-growing textarea via CSS `field-sizing-content` — no JS height measurement. Single shape copied from the ReactBits prompt bar: the field is one theme-rounded card (`rounded-xl`, the scheme ladder answers the radius), textarea on top, toolbar row below with attachment then the model trigger at the left and the mic then the send tile at the right. Every toolbar button is the same `size-9` circle.
- Controlled `value` / `onValueChange` or uncontrolled `defaultValue`. `Enter` submits (blank text, `disabled` and `loading` blocked), `Shift+Enter` inserts a newline, and IME composition never submits. Uncontrolled clears after submit; controlled leaves clearing to the caller.
- `attachItems` (MenuConfig[]) turns the plus into a menu trigger (ReactBits-style source rows: name label + `shortcut` slot as the muted description) and wins over the plain `onAttach` button channel; `onAttachSelect` receives the picked row. Both the attach and model menus open upward above the input area (never drop below the bar) on a wide panel, so label + description never ellipsize.
- Optional `onAttach` / `onVoice` / `onStop` render those buttons only when provided; `loading` swaps send for stop; `leading` / `trailing` are free toolbar slots; `attachNode` / `voiceNode` / `sendNode` / `stopNode` fully override each icon (`voiceNode` also overrides the recording waveform).
- Voice keyboard twin: holding `Alt` in the textarea fires `onVoice` (once, repeat-guarded), releasing fires `onVoiceEnd` — the component owns the gesture and the callbacks; the recording boolean and real capture stay with the consumer. A `kbd Alt` tooltip hint pops when the mic is keyboard-focused (`voiceHint` / `voiceHintKey` slots, same recipe as the password hint).
- `modelLabel` (required to show the model area) keeps the current model visible at the toolbar's left and opens a `DropdownMenu`; `modelItems` are `MenuConfig[]` where each model item's `children` are its thinking-strength submenu. `onModelSelect` receives the picked `MenuItemConfig`. Model names and thinking levels are consumer data — the component ships none. `modelNode` overrides the trigger content; `menuClassNames` carries menu appearance (the skin injects it).
- `recording` swaps ONLY the mic icon for a decorative `Waveform` (5 bars) inside the same `size-9` button — ReactBits / Codex style; the textarea stays editable and nothing covers the bar. The mic click is a toggle: idle click fires `onVoice`, recording click fires `onVoiceEnd`. The transcript landing in the draft is the consumer's job (fill `value` yourself, like ReactBits' `onDictate` returning a transcript), as is real capture (permission, AudioContext, transcription).
- Blueprints: `blueprints/app/ui/{components,skins}/promptbar.md`.

## Waveform

- Decorative recording bars: a row of equal-height bars whose `scaleY` rotates through preset height sequences. No microphone permission, no audio analysis — the animation is purely visual feedback for a recording state.
- `active` gates playback (and is suppressed under reduced motion); `seed` deterministically picks one of the preset sequences so SSR and client agree, with per-instance variety; `bars` sets the count, `step` the frame interval; idle and reduced-motion show a static frame rather than hiding.
- Only `transform` animates (tokenized `transition-transform`), so it respects the motion budget; roots carry `role="img"` + `label`, bars are `aria-hidden`.

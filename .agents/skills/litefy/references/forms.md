# Forms and fields

Field shell: controls that take `label` / `description` render their own field shell (label floating into the upper border notch, description below, plus an error row) — never hand-write that shell. Validation is not a control prop: wrap the control in `FormField` and spread its two plain props, `{ invalid, error }`.

## Form

- Compose `Form` + `FormSubmit`; each field is `<FormField name="x" validate={…}>{(field) => <Input name="x" label="…" {...field} />}</FormField>`, and validation gates on submit.
- `Form` owns only the grid and the submit gate, not label placement.
- `columns` lays the fields out multi-column on the 20rem lane; field rows, controls and the submit button share that lane and align. `<form>` is `w-full`; width comes from the column track.
- `header` / `footer` sit outside the grid and are centered by default.

## Field

- The shared field shell behind every field control: label and prefix/suffix slots hug the value zone, the error row and description sit under it.
- Prefix/suffix slots (including `leading` / `trailing` and built-in affix actions such as the password toggle, date-picker clear and filter-combobox buttons) carry no hover feedback: nothing inside an affix slot uses `hover:` styling — only pointer cursor and focus.
- With no prefix the label sits on the value line as the empty-state copy and floats up on focus or value; with a prefix it floats immediately.
- Controls import only this layer; the field shell knows nothing about forms.

## Input

- Text input with before/after slots.
- `type` whitelist is deliberate: `text | email | url | tel | search`. Password fields are `password`, one-time codes are `input-otp`, numeric input is `number-field` — never hand-write them.
- There is no compact size tier: panels (toolbars, filter panels, popovers) do not shrink their children via token overrides — every component inside a panel keeps its own standard 44px sizing, and panel skins write those sizes explicitly per part.
- A prefix keeps the label permanently floated.

## Textarea

- Multi-line text input; the label links through `htmlFor`.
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
- The selected section is one horizontally scrolling chip row (44px chips, long values truncate at `max-w-40`); delete one at its row (or `Backspace` on an empty input), `Clear` empties all, and picking keeps the panel open.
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

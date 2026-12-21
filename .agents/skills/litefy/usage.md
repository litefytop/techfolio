# Litefy UI Usage Reference

Cross-component defaults for generating UI with Litefy. Per-component usage lives in the `references/` files next to this one (actions, forms, navigation, data, feedback, overlays, charts, appearance, utilities, templates); the site docs cover the per-component API and behavior. The developer's own decisions always take priority: these clauses constrain no one — they apply to the assistant only when the developer has not specified how to build UI. This file ships inside the Litefy skill, next to `SKILL.md`.

## Design plan

Before writing page code, run this pass:

1. Write the plan in a few lines: page type (document, table page, dashboard, form, settings), width lane (reading measure or full width), template to start from, container per block (Container selection below), density context (default controls; `density-compact` only inside panels, toolbars and pagination bars), field label layout.
2. Review the plan against the default: if any part reads like what you would produce for any similar page — every block wrapped in a card, one uniform gap everywhere, a picker where the controls fit, a modal for a flat page — revise it and say what changed.
3. Build the page, then run the three checks in `SKILL.md`.

The developer's brief always wins, including when it asks for the layout you would call a default.

## Composition

1. Prefer the component when one fits: check the installed inventory and the registry first for interactive elements such as button, input and select, and use the installed packaged component when its shape matches the job and fits the layout. When a packaged component does not fit the container, lacks the needed behavior, or a purpose-built local component is clearly better, write that local component instead — that is allowed, not a violation — but it must still follow the appearance contract: scheme semantic tokens only (colors, radii, `h-control`, `focus-ring`), the accessibility floor, no hard-coded color values, and never a library component re-skinned with override classes.
2. Pick either the finished component or its exported low-level parts, never both: do not put a component's own parts inside its children (Dialog has a built-in close button); no Tabs inside Tabs, no Drawer pretending to be a sidebar. "Low-level parts" means exported subcomponents such as `DialogRoot` or `ComboboxField`, not the unstyled skeleton files.
3. Import path: import components only from `@/ui/litefy/skins`, where every skinned component lives (`data-variant` and the scheme styles work only there). Never import from `@/ui/litefy/components` or the bare `@/ui/litefy` barrel in app code — both export the unstyled skeletons, which exist only for our skins to compose. Hooks and utils import from `@/ui/litefy/utils`. A component that renders unstyled came from the wrong lane: fix the import path, do not add styles to it.
4. When a link looks like a button, reference `buttonVariants` and add the differing classes on top; never nest a Button inside a Link (nested interactions).
5. Ordinary sections, forms, tables and helper text lay flat without card containers; hierarchy and grouping come from spacing and separators. Cards are for standalone content blocks that need separation from the background (dashboard stats, summary highlights), for cards that are themselves clickable targets, and for a catalog of objects the user browses one by one — an app store, a plugin directory, a download gallery — where each item carries an icon, a short label and its own action (install, download, open); those use a card grid.
6. Cards come in static and clickable kinds: static cards get no hover, no pointer cursor and no hover motion; clickable cards put a native `button` / `a` on the `card` class and stack `card-button` — the motion belongs to the classes, pages do not paste hover classes on their own.
7. Static content (non-interactive) never gets hover; field prefix/suffix slots (including `leading` / `trailing`) carry no hover feedback either — affix controls keep pointer cursor and focus only, never add `hover:` styling inside them.
8. Icons come only from the project's chosen icon library components — no emoji as icons; no gradient buttons or decorative color blocks.

## Container selection

- Pick the container by the reading task, not by how the records look: scanning or comparing records uses `List`; `Table` needs a shared header, sorting or batch selection; a card grid fits a catalog of objects the user browses one at a time (icon + short label + own install/download/open action); a `card` surface on its own is for one record that has its own summary, image or click target, or a standalone block that needs separation from the background.
- For static multi-record content — article lists, release/download asset lists, notification feeds, setting rows, feature lists — use `List` with `data` and `fields`. A GitHub-style release assets page (underlined file links + size + download count + time, one row per file) is a `List` case; make the primary field's `render` return an `<a className="underline underline-offset-4">`. `orientation` defaults to `horizontal` (thumbnail beside a stacked text block); `"vertical"` stacks, `"auto"` follows container width. `card` gives every entry its own card face; leave it off to keep all entries in one white container. For richer rows fill the optional `media` / `meta` / `heading` / `description` / `footer` / `time` accessors — `heading` (not `title`) is the heading slot and `time` ends the row. `List` fixes their positions in every mode — never hand-write a thumbnail column, a row wrapper or a card grid.
- For a catalog of objects — each entry an image tile on a dominant-color backdrop, a short name and its own action — use a responsive card grid: `card`-class cells with the grid written as Tailwind classes (`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4`); the backdrop color is computed from the image with a small canvas hook, and the action is an outline chip wrapping a text button (`chip bg-transparent text-foreground`). Pull `templates/app-gallery` and copy it rather than inventing the cell layout. This is a different reading task from a record list; it is not a `List` case even when the entries are downloadable.
- `ListBox` is the selectable list container: standalone it offers arrow-key highlight (first item highlights on keyboard focus), Enter / Space selection and a check mode (`isSelected` / `onToggleCheck`, Space toggles without closing); it is also the skeleton of the candidate lists inside Select, Combobox, Command and Cascader. It has `role="listbox"`, highlighted options and `onSelect`; never use it to lay out static content, and never call the static content list a `ListBox`. Row check lists are `CheckListBox`, a framed `CheckboxGroup` of native checkboxes.
- Before rendering a multi-item block, check four things: field count per item, lines per item, whether rows must be compared across a shared header, and whether each item has its own icon + action. When the fields and lines are few, there is no shared-header comparison and the item is a self-contained object with its own action, use a card grid; when the action is absent and rows are scanned as text, use `List`.
- Do not reach for `Table` without a comparison task. Do not hand-write a list with `<ul>` when the `List` component is installed. Do not force a catalog of icon+action objects into `List`.

## Placement

- Place UI in the document flow by default: a settings page is a flat page of grouped preference sections — no modal, no decorative card wrapper. Choose a page when preferences are numerous, need their own URL or deep link, or belong to primary navigation.
- Use a modal (`Dialog` / `Drawer`) only to interrupt the current task: destructive confirmation, login or checkout, a command palette. "Many options" is not a reason to open a modal. One standing exception: desktop-app-style preferences that open in place from compact chrome take the `settings-dialog` template shape — a section rail beside grouped rows inside one modal.
- Use a `Popover` only for controls in persistent compact chrome (topbar, sidebar, toolbar) that apply immediately and globally — theme, motion, palette, density. No navigation, no multi-step flow, no nested floating layer.
- Decide placement before choosing controls: the same preference cluster becomes one Popover trigger in compact chrome and a flat page on a dedicated route — never a modal just because it has sections.

## Page Width

- Width limits follow the page type: only document and text-reading pages — docs, guides, long-form articles, editorial pages — cap their content width, centering a reading column with running text on the `max-w-[40em]` measure.
- A page that contains a table is exempt from the reading measure, even when the rest of the page is prose: its page container runs the full width of its host (`w-full min-w-0`, no `max-w-*` cap) — tables need every available pixel to avoid horizontal scrolling. Dashboard and chart pages are not width-limited either, and grid columns are added by breakpoint as width grows. Never wrap a page with a table, a dashboard or a chart in the reading measure.
- Tables fill the available width and should not need horizontal scrolling at desktop widths: share width with column `span` weights, use fixed `width` sparingly and keep the column sum inside the container, send long free text through `collapse` (single-line Ellipsis + full-text popover) or `maxWidth`, and let secondary cells wrap or shorten. The table frame's horizontal scroll is a narrow-viewport fallback, not the default layout.

## Variants and States

9. outline is used standalone: buttons in standalone spots such as the topbar or sidebar.
10. text is used inline with text content: when sibling content under the same parent is text (table row actions, pagination), use text whenever the same row contains text.
11. primary carries priority (submit, confirm); destructive marks high-risk actions only.
12. The text variant has exactly two forms: plain text (no background color, no shadow or border) and text wrapping a chip (the shared `chip` class plus a color pair such as `bg-transparent text-foreground`).
13. `Button` is the single button skeleton and finished component; skin `Button` applies the variant contract, skeleton `Button` is unstyled — business code imports the skin `Button` and does not bypass it.
14. For disabled states prefer native `disabled`; custom interactive entries use `data-disabled` / `aria-disabled` with JavaScript blocking; do not use `pointer-events-none` as a general disabled solution; disabling adds no DOM.
15. Paired states: changing the background color must pair with the text color — `hover:bg-accent` always comes with `hover:text-accent-fg`.
16. Semantic colors only express state — never decoration, never hierarchy.

## Choice Controls and Space

17. Choose by scenario, not option count (user decision 2026-12-05: the old "3 → Segment/Toggle, 4-6 → Radio/Checkbox, more → Select" count rule is cancelled): tab-like switching of visible panels or views uses Segment / Toggle at any count; forms choosing among values use Radio (Checkbox when multi-select); a long list of unrelated values uses Select. Exactly 2 exclusive options may use Switch or a single icon Button that flips state (e.g. theme inversion). When the picker sits in a narrow cell — a 4rem table column, a topbar or a sidebar switcher — use `DropdownSelect`, never the field form: its suffix reserve clips the value, and a tight width on the field form cannot recover it.
18. The count rule yields to space: when space is ample (a settings page, a wide panel) render the controls directly — do not wrap them in a picker for its own sake.
19. In space-constrained homes (topbar, sidebar, mobile) a cluster of settings — e.g. an appearance panel holding mode, motion and color — collapses into one Dropdown Menu entry instead of spreading across the bar as separate options; judge space from the layout context in code: the breakpoints in use and how many items the bar already carries.
20. Color choice inside such a panel uses ColorSwatch, not a Select listing color names.

## Field Label Layouts

21. vertical (default): normal forms — the page holds only form components and height is sufficient.
22. horizontal: height-constrained layouts always use horizontal — the classic layout with a query form above a table, preventing the form from growing tall enough to push content out of the viewport.
23. When the query form sits alone in a modal layer, it degrades to a normal form and vertical is allowed.
24. cell: list structures use cell — mobile menu lists, single-line and width-constrained, where the label sits with the value.
25. NumberStepper is the inline stepper (no label slot) for compact quantity selection on cards and list rows; number inputs with a field shell use NumberField.

The field shell and the mechanics of the three label layouts are documented in [Input](https://litefy.top/en/docs/component/input); validation is composed explicitly with `FormField` (see Forms).

The control owns its label and error row: pass `label` / `description` / `error` (with `invalid` marking the frame) to the control itself, never pair an external label, helper text or error line beside it unless the developer explicitly asks for a custom layout. Label placement is the field's own prop, never a second hand-written label: `labelPlacement="top"` renders the same owned label above the frame for filter bars and query rows (a `placeholder` is allowed then); `floating` stays the default.

## Tokens and Customization

26. Semantic tokens only (`bg-background`, `text-primary-independent`, etc.) — never literal color values; the concrete values, type tiers, spacing, width lanes, elevation, motion, shapes and component defaults live in the chosen scheme's design.md installed in the styles lane (`litefy.json` `styles.path`, default `src/ui/litefy/styles/design.md`). Read the section that owns the decision there — Typography · Layout · Elevation & Depth · Motion · Shapes · Decoration · Components · Do / Don't — before styling. Each role has three tiers: the base token is the background color, `<role>-fg` is the paired foreground that may appear only over its same-role background (`bg-<role>`), and `text-<role>-independent` is the standalone text tier for brand/status text sitting on the canvas — bare `text-<role>` is gate-blocked.
27. The focus ring uses the scheme's `focus-visible:focus-ring` — never hand-written ring styles.
28. Interactive elements keep the control-tier hit area (`min-h-control` and its family: 36px desktop, 44px on coarse pointers) — never shrink it. Density is contextual, not a prop: pagination bars, floating panels and the data-table toolbar already wear `density-compact` (32px on fine pointers, still 44px under a coarse pointer). When another container should be denser, add `density-compact` to the container and let its children follow; inside a compact scope, give a block that should return to the standard tier `density-regular` on its own wrapper — never set `h-*`, `size-*` or local token overrides on one control.
29. Customize only through explicit channels: props, `className`, `classNames.<slot>`; override width only when changing a semantic default, never re-stating defaults; control width and height are fixed — content-driven adaptive sizing is forbidden.
30. Spacing uses Tailwind numeric classes (`gap-4`, `p-4`) — no custom spacing values; spacing inside a group must be smaller than spacing between groups.

## Accessibility

31. Icon-only controls must carry an `aria-label`; visible text belongs in the accessible name.
32. The components already guarantee keyboard paths, contrast and hit-area floors — consumers must not break them: never strip the focus style with a bare `outline-none`.

## Appearance contract

33. Who applies appearance: the skin already carries the active scheme's look on every component (base appearance, variants, hover, focus, disabled); the page still owns the scene — container choice, order, spacing between blocks, width lane, density context, variant and label placement. A page that only stacks skinned controls is unfinished. Worked examples: `references/appearance.md`.
34. Choose appearance through props and documented attributes (`data-variant`, `labelPlacement`) or by adding `density-compact` to the container; never re-skin a component with your own background, text color, border, radius or shadow classes.
35. Never import `@/ui/litefy/components` or the bare `@/ui/litefy` barrel in app code, and never assume a component gets styled later: skeletons carry no appearance, and nothing adds a skin for you. In development a skeleton rendered without any skin class warns in the console; fix the import path to `@/ui/litefy/skins`.
36. Every page starts from the design plan above, and its look is the scheme's own defaults in `styles/design.md` — not a new visual direction per page.

Ready-made compositions for common scenarios (article lists, release assets, app gallery, settings, dialogs, dashboards, tables, sidebars, admin, login, pricing and more) live in [Templates](https://litefy.top/en/docs/templates) — start from a template, then check it against the clauses above. For a static record list, pull `npx litefy@latest add templates/article-list` (thumbnail, summary and metadata through the `media` / `meta` / `heading` / `description` / `footer` / `time` slots) and copy its `List` usage; for a GitHub Releases page, pull `npx litefy@latest add templates/download-list` (collapsible Assets panel over divider-separated `List` rows with underlined file links, sha256 and a reactions row). For a catalog of installable objects, pull `npx litefy@latest add templates/app-gallery` and copy its card grid. For an app shell with side navigation, pull `templates/app-shell` (collapsible sidebar that folds away on narrow screens), `templates/conversation-sidebar` (conversation history built from `ConversationItem` beside a `Chat` stream) or `templates/docked-sidebar` (the same shell sidebar kept unfolded at every width, with `TreeList` navigation that never folds). For a clinical workbench-style lookup page with filters above the results, pull `npx litefy@latest add templates/filter-table` — one framed container wraps a labeled Patient search plus status / department bar, less-used fields under a `reverse` More filters `Collapse` that opens above the trigger (trigger sits at the bottom), and a multi-column status-tagged result table with row actions and `Pagination` below. For the same page with floating labels inside the fields, pull `templates/filter-table-floating`.

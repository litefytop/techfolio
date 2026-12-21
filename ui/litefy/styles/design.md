---
version: alpha
name: Litefy UI — Minimal
description: Design language of the Litefy UI soft-minimal style template (slug minimal) — a minimal skeleton over quiet soft surfaces: monochrome-first with a single brand colour, diffuse paired shadows, field shells carrying the two-layer base with hover-only `accent`, and a 4px numeric spacing grid. The YAML block is the sole numeric authority for tokens; the prose states rules and destinations.
colors:
  background: 'oklch(98.4% 0.003 247.858)'
  foreground: 'oklch(14.5% 0 none)'
  muted: 'oklch(96.8% 0.007 247.896)'
  muted-fg: 'oklch(14.5% 0 none)'
  disabled: 'oklch(87% 0 none)'
  disabled-fg: 'oklch(43.9% 0 none)'
  accent: 'oklch(86.9% 0.022 252.894)'
  accent-fg: 'oklch(14.5% 0 none)'
  border: 'color-mix(in oklab, var(--accent) 50%, transparent)'
  primary: 'oklch(20.8% 0.042 265.755)'
  primary-fg: 'oklch(98.5% 0 none)'
  primary-hover: 'oklch(42.8% 0.042 265.75)'
  destructive-fg: 'oklch(44.4% 0.177 26.899)'
  destructive: 'oklch(97.1% 0.013 17.38)'
  destructive-hover: 'oklch(93.6% 0.032 17.717)'
  destructive-border: 'oklch(88.5% 0.062 18.334)'
  destructive-fill: 'oklch(70.4% 0.191 22.216)'
  info-fg: 'oklch(42.4% 0.199 265.638)'
  info: 'oklch(97% 0.014 254.604)'
  info-hover: 'oklch(93.2% 0.032 255.585)'
  info-border: 'oklch(88.2% 0.059 254.128)'
  info-fill: 'oklch(70.7% 0.165 254.624)'
  success-fg: 'oklch(44.8% 0.119 151.328)'
  success: 'oklch(98.2% 0.018 155.826)'
  success-hover: 'oklch(96.2% 0.044 156.743)'
  success-border: 'oklch(92.5% 0.084 155.995)'
  success-fill: 'oklch(79.2% 0.209 151.711)'
  warning-fg: 'oklch(47.3% 0.137 46.201)'
  warning: 'oklch(98.7% 0.022 95.277)'
  warning-hover: 'oklch(96.2% 0.059 95.617)'
  warning-border: 'oklch(92.4% 0.12 95.746)'
  warning-fill: 'oklch(82.8% 0.189 84.429)'
  destructive-independent: 'oklch(44.4% 0.177 26.899)'
  info-independent: 'oklch(42.4% 0.199 265.638)'
  success-independent: 'oklch(44.8% 0.119 151.328)'
  warning-independent: 'oklch(47.3% 0.137 46.201)'
  dark-background: 'oklch(37.2% 0.044 257.287)'
  dark-foreground: 'oklch(98.5% 0 none)'
  dark-muted: 'oklch(44.6% 0.043 257.281)'
  dark-muted-fg: 'oklch(98.5% 0 none)'
  dark-disabled: 'oklch(26.9% 0 none)'
  dark-disabled-fg: 'oklch(70.8% 0 none)'
  dark-accent: 'oklch(92.9% 0.013 255.508)'
  dark-accent-fg: 'oklch(14.5% 0 none)'
  dark-border: 'color-mix(in oklab, var(--accent) 50%, transparent)'
  dark-primary: 'oklch(92.9% 0.013 255.508)'
  dark-primary-fg: 'oklch(14.5% 0 none)'
  dark-primary-hover: 'oklch(70.9% 0.013 255.508)'
  dark-destructive: 'oklch(57.7% 0.245 27.325 / 20%)'
  dark-destructive-fg: 'oklch(80.8% 0.114 19.571)'
  dark-destructive-hover: 'oklch(57.7% 0.245 27.325 / 30%)'
  dark-destructive-border: 'oklch(39.6% 0.141 25.723)'
  dark-destructive-fill: 'oklch(63.7% 0.237 25.331)'
  dark-info: 'oklch(54.6% 0.245 262.881 / 20%)'
  dark-info-fg: 'oklch(80.9% 0.105 251.813)'
  dark-info-hover: 'oklch(54.6% 0.245 262.881 / 30%)'
  dark-info-border: 'oklch(37.9% 0.146 265.522)'
  dark-info-fill: 'oklch(62.3% 0.214 259.815)'
  dark-success: 'oklch(62.7% 0.194 149.214 / 20%)'
  dark-success-fg: 'oklch(87.1% 0.15 154.449)'
  dark-success-hover: 'oklch(62.7% 0.194 149.214 / 30%)'
  dark-success-border: 'oklch(39.3% 0.095 152.535)'
  dark-success-fill: 'oklch(72.3% 0.219 149.579)'
  dark-warning: 'oklch(66.6% 0.179 58.318 / 20%)'
  dark-warning-fg: 'oklch(87.9% 0.169 91.605)'
  dark-warning-hover: 'oklch(66.6% 0.179 58.318 / 30%)'
  dark-warning-border: 'oklch(41.4% 0.112 45.904)'
  dark-warning-fill: 'oklch(76.9% 0.188 70.08)'
  dark-destructive-independent: 'oklch(80.8% 0.114 19.571)'
  dark-info-independent: 'oklch(80.9% 0.105 251.813)'
  dark-success-independent: 'oklch(87.1% 0.15 154.449)'
  dark-warning-independent: 'oklch(87.9% 0.169 91.605)'
typography:
  sans:
    fontFamily: '"Gill Sans", "Gill Sans MT", Calibri, sans-serif'
  mono:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
  headline:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 'clamp(2.25rem, 1.5rem + 3vw, 3.75rem)'
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.025em
  h1:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.75rem
    fontWeight: 600
    lineHeight: 1.35
  h2:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.375rem
    fontWeight: 600
    lineHeight: 1.35
  h3:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.35
  h4:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.35
  h5:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.0625rem
    fontWeight: 600
    lineHeight: 1.35
  h6:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1rem
    lineHeight: 1.75
  description:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.125rem
    lineHeight: 1.75rem
  label:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 0.75rem
    fontWeight: 600
    letterSpacing: 0.025em
  overline:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 0.75rem
    fontWeight: 500
    letterSpacing: 0.1em
  kicker:
    fontFamily: '{typography.sans.fontFamily}'
    fontSize: 1.625rem
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: 0.1em
    textTransform: uppercase
  code:
    fontFamily: '{typography.mono.fontFamily}'
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.25rem
rounded:
  sm: 10px
  md: 12px
  lg: 14px
  xl: 18px
  full: 9999px
  pill: 9999px
spacing:
  base: 0.25rem
  pad-block: 3rem
heights:
  control: 2.25rem
  field: 2.25rem
borders:
  control: 0px
  hair: 1px
  frame: 1px
motion:
  duration-sm: 150ms
  duration-md: 300ms
  duration-lg: 500ms
  press-inset-delay: 80ms
  ease-frame: 'cubic-bezier(0.4, 0, 0.2, 1)'
---

# Litefy UI — Minimal design language

## How to use this file

1. This file is the scheme's design language, installed next to `styles/index.css`. The YAML block above is the numeric authority for the tokens it lists; `index.css` implements them and answers mechanism values (focus, tracks, motion, shadows). Where prose and YAML disagree on a listed token, YAML wins and the conflict is reported.
2. The Litefy skill decides **what to use and when** (component choice, composition, behaviour, interaction traps). This file decides **how it looks**: colour roles, type tiers, spacing, width lanes, elevation, motion, shapes, decoration and component defaults.
3. Sections: **Overview** (identity and non-negotiables) · **Colors** · **Typography** · **Layout** · **Elevation & Depth** · **Motion** · **Shapes** · **Decoration** · **Components** · **Do / Don't**. Read the section that owns a decision before writing or editing UI.
4. Precedence: an explicit user request beats this file; this file beats model taste. When a user request breaks a hard ban, explain it and offer the compliant alternative, then follow the user's final call. Audits report problems; they do not auto-fix.

## Overview

1. Look: flat pale-grey neutral surfaces, hairline soft borders, diffuse soft shadows, 6–18px rounded corners, one near-black (near-white in dark) brand colour, generous whitespace, no spare colour. Field family: the whole face is one `background` surface — shell and inner parts share it. Seven identity points: **monochrome first, hairline soft borders, diffuse soft shadows, same-surface muted, large radius ladder, one brand colour, whitespace hierarchy**.
2. Intent: soft minimalism is "minimal skeleton × soft surfaces". The skeleton is colourless — colour always carries meaning; if you cannot say which state or action a colour marks, it should not be there. Surfaces borrow light neumorphism: `muted` sits one step below the canvas for the base, without high-contrast 3D. Hierarchy comes from type size, whitespace, boundaries and surface relief — never from lowering opacity or greying text. Built for dense product UI: tools, consoles, docs, forms.
3. Surfaces: two resting surfaces only — `muted` (base and local containers) and `background` (reading canvas). Cards, controls and overlays sit on `background`; layers are separated by borders and shadows.

## Colors

1. Two resting surfaces: `muted` is the base and local container, `background` is the reading canvas. The page root is always `muted`; topbar / sidebar / footer declare no background and inherit the root; `main` / hero declare `background`. Dialog and popover panels use `background` and separate through the scrim or shadow.
2. `accent` / `accent-fg` are hover-only interaction colours, never a static block background; chat bubbles and code chips read `muted`; skeleton blocks read the shared derived `skeleton` token (`bg-skeleton`). `primary` / `primary-fg` / `primary-hover` is a three-token set: `primary` is the strong solid (active surface `bg-primary` + `text-primary-fg` on primary buttons, Segment, Toggle, Tabs primary, checked states, selected calendar day), the brand text colour (toc / tree / listbox active rows, tabs line variant, current page, in-body links, check marks) and icon-grade indicators (row-leading markers, slider and switch fills, timeline dots). Reading-surface activation (toc / tree / listbox) is a marker plus `text-primary-independent`, never a full wrap background. `primary-hover` is the same-hue deeper step; `primary-fg` is the paired ink on strong blocks. Focus outlines, rings and `shadow-checked` read `primary`. `primary` is scarce: never a large resting area.
3. Tracks and progress grooves are cut-outs that reveal the `muted` beneath and are read by the `border` contrast line; `background` and `muted` need not reach 3:1. A control at rest shares the canvas colour and separates through `border` and the focus ring.
4. There is no runtime colour ladder: `muted` / `background` / `primary` are answered only by the `:root` / `.dark` base blocks, `-foreground` (written `-fg`) is single-source. Another palette comes from a custom preset or a whole-scheme switch. `disabled` stays fixed neutral grey and never follows the brand hue; the semantic four answer one shared soft set (red / blue / green / amber, identical in every scheme): day background 50, `-fg` 800, `-border` 200 and `-fill` 400, night a 600 tint at 20% with `-fg` 300, `-border` 900 and `-fill` 500; `-hover` steps one shade deeper (100 day / 600 tint at 30% night), and `-independent` matches the tier `-fg` (800 day / 300 night) as literal AA text on the canvas; `-fill` is the opaque 400 / 500 graphic-fill tier — meter / progress / trend fills and status dots read `bg-<status>-fill` / `fill-<status>-fill`, never the soft 50 background tier. `destructive` exists; `card` / `popover` are alias slots that follow `background`; `secondary` does not exist — non-primary buttons use the `outline` variant.
5. Numeric values live only in the YAML above. Gradients are carried only by the `--fill-*` channel; base colour tokens stay solid.

## Typography

1. One sans family (`typography.sans`), code in `typography.mono`. Nine reading roles plus two display roles (`headline` / `kicker` — single-hang only, never inside the long-form scope), not a size scale. The ladder is named in `@theme`: `--text-h1…h6`, `--text-headline`, `--text-kicker`, `--text-overline`, `--leading-head`, `--leading-headline`, `--leading-body`, `--tracking-headline`, `--tracking-overline`, `--text-table-code`. Write tier names (`text-h1 leading-head`), never invented values (`text-[15px]`).
2. Tiers:

   | Tier          | Token / utility                    | Size                              | Weight | Use                                        |
   | ------------- | ---------------------------------- | --------------------------------- | ------ | ------------------------------------------ |
   | `headline`    | `typo-headline`                    | clamp 2.25rem → 3.75rem           | 700    | First-screen / display only, one per screen |
   | `kicker`      | `typo-kicker`                      | 1.625rem, uppercase, widest track | 500    | Lead-in line above the headline             |
   | `h1`          | `text-h1`                          | 1.75rem                           | 600    | Page title                                  |
   | `h2`          | `text-h2`                          | 1.375rem                          | 600    | Section title (ships a bottom divider)      |
   | `h3`–`h6`     | `text-h3`…`text-h6`                | 1.25 → 1rem                       | 600    | Subsections; **never skip a level**         |
   | `body`        | `text-base leading-body`           | 1rem / 1.75                       | 400    | Paragraphs                                  |
   | `description` | `text-base` → `sm:text-lg`         | 1rem → 1.125rem                   | 400    | `foreground` explanatory text               |
   | `label`       | `text-xs font-semibold tracking-*` | 0.75rem, +0.025em                 | 600    | Field labels, group headings                |
   | `overline`    | `typo-overline`                    | 0.75rem, uppercase, widest track  | 500    | Section eyebrow                             |
   | inline code   | `text-sm` (mono)                   | 0.875rem                          | 500    | Inline code in titles and body              |

3. Heading line height is `leading-head` (1.35); body line height is `leading-body` (1.75); paragraph spacing ≥ 1.5 × line height; no justification; reading measure `max-w-[40em]` (40 CJK characters or 80 Latin characters, scales with font size), page frame 80rem; **focusable input text on small screens must be ≥ 16px** (iOS Safari zooms the page below that). Error and empty-state copy states "the problem + the next action".
4. Long-form scope (`typography` class; no component, no export): declared in `index.css` under `@scope (.typography) to (.not-typography)` in `@layer base`, element selectors only — `@scope` adds no specificity, so variants, classes and inline values still override it. Character styles come from the single-hang family via `@apply typo-*`, the scope only adds rhythm between blocks and gives the first block no top margin. Non-long-form islands (demo panels, code blocks, components with their own rhythm) opt out with `not-typography`. Business code must not re-declare inside a container what the scope already gives. Baseline: Chrome 118+ / Safari 17.4+ / Firefox 128+.
5. Single-hang family (classes, no component, no export): `typo-h1`…`typo-h6`, `typo-headline`, `typo-kicker`, `typo-body`, `typo-quote`, `typo-list`, `typo-code`, `typo-link`, `typo-inline-link`, `typo-overline`, `typo-secondary`. Links: `typo-link` is the navigation tier — brand text, underline on hover, trailing arrow, `white-space: nowrap`; `typo-inline-link` is the prose tier — always underlined, underline offset one step, thicker on hover. `typo-secondary` is the scheme's canvas-level secondary ink (`typo-secondary` values live in the CSS variables `--typo-secondary-color` / `-dark`); `muted-fg` is only for ink on an actual `muted` surface.
6. Chinese/Latin mixed text: `text-autospace` and `text-spacing-trim` handle spacing and punctuation squeeze with graceful degradation; never insert spaces or rewrite text with JS.
7. Tracking runs opposite to size: large sizes tighten (negative tracking) and small / uppercase labels open up (`tracking-label`); em units only, never px. Each tier is answered separately; one line height never covers all tiers.

## Layout

1. All spacing uses the Tailwind numeric scale (`gap-3`, `p-6`) on one base value `--spacing` 0.25rem (4px grid), half steps (2px) allowed; no hand-written px. Semantic names are documentation only: `xs`=1, `sm`=2, `md`=3, `lg`=4, `xl`=6, `2xl`=8. Sibling gap baseline `gap-4` (1rem). Nesting rule: inner gaps are smaller than outer gaps (`gap` < `mt`, control padding < gap between controls) and differ by at least one step (4 units).
2. Three page-whitespace roles, never mixed: inline gutter (topbar / sidebar / `main`) `px-4` → `md:px-6` → `lg:px-8`; section rhythm `py-12` → `md:py-16` → `lg:py-20` (the same values are available as `--pad-block` 3rem / 4rem / 5rem for inline styles and must match); box padding `p-6`; cards `p-4`.
3. `main` is a container, not a block; the scheme puts no global styling on bare page elements — markup writes its own numeric spacing per breakpoint.
4. Breakpoints: 40rem / 48rem / 64rem. The long-form column's own 80rem split belongs to Toc, not to these three. Container-query breakpoints are grouped by purpose: compact group 28rem (Pagination). New uses join an existing group; never invent a value.
5. Size and layout: prefer max-width fluidity; content columns centre with `margin-inline: auto` (reading measure `max-w-[40em]`, page frame `max-w-320` = 80rem). Width and height come from the `--spacing` scale and scale with the scheme; `--container-*` is for `@container` breakpoints only, never a width utility; no cross-scheme fixed boxes, no rem literals except the `em` reading measure; one width utility per element.
6. Width lanes — pick the lane first, then the value; one lane and one `max-w-*` per element; multiple caps compose with `min()`; spaces inside arbitrary values are written `_`:
   - **Reading lane** — continuous prose: `max-w-[40em]`, scales with font size, not with the spacing grid.
   - **Field lane** — Input / Password / NumberField / Select / MultiSelect / Combobox / Cascader / ComboboxField / DatePicker / DateRangePicker / FilterCombobox / Upload: `w-full min-w-0 max-w-[20rem]` (fixed 320px, does not scale with `--spacing`, no fixed min-width). Field row chrome shares the cap so row, control and button align. Textarea is a block-level control outside this lane: `w-full min-w-0`, full container width with no cap (narrow it through `className` when needed).
   - **Content container lane** — standalone content blocks: `w-full min-w-0` plus fixed rem caps `sm` 20rem, `md` 24rem, `lg` 28rem, `xl` 32rem (Transfer adds `2xl` 40rem). Defaults: Card 24rem, ListBox 28rem, Chat 32rem, Transfer 40rem; overridable by size prop / `className` / `classNames.root` / `style`. Form is not in this lane: `<form>` is a structural `w-full` lane whose field grid tracks read 20rem with the column count set by `columns`, centred, buttons in the footer.
   - **Structure lane** — Banner / Callout / Accordion / Collapse / Details, plus charts, gauges, tables, trees, tabs, steps, timelines: `w-full min-w-0`; internal scroll or wrapping handles narrow containers, no fixed min-width on the root.
   - **Overlay lane** — popover-class panels size to content, `max-w-[min(20rem,calc(100vw_-_1rem))]`, no fixed min-width; a panel anchored to a field may match the field width exactly. Dialog defaults to `max-w-[28rem]` and yields to stage width; Drawer takes `w-full` / `h-full` on its main axis with 20 / 24 / 32rem caps and `min-w-0` / `min-h-0`.
   - **Fixed-tier lane** — fixed-form controls, the Toc rail, paper and internal structure use the `--spacing` scale: small control containers take multiples of 11, containers multiples of 16. `min-w-control`, `min-w-11` and `size-*` are internal stable sizes, not a generic root min-width.
   - Consumers override only semantic defaults; width props can pass inline runtime values and `style` must win when written later. Width stability: in normal flow a control's width and height are fixed tiers — changing the selected label, count or badge number must not resize it (fixed parent width + truncate inside; triggers with state-dependent labels sit in a fixed-width container).
7. Hit areas: `--height-field` (bordered input shells) and `--height-control` (every other interactive box) both answer 2.25rem (36px) on fine pointers and step up to 2.75rem (44px) under `@media (pointer: coarse)`, kept as separate semantics so the two densities can be tuned independently; there is no per-component compact tier — panel components read the same token. Three lanes: whole box `min-height` to the control height (36px desktop / 44px coarse); pseudo-element extension for elements that would break density (sliders thumbs, icon buttons, corner badges) with `content: ""; position: absolute; inset: calc(50% - var(--height-control) / 2)`; inline text exemption (prose links, tooltip trigger words, toc / breadcrumb links). Hard floor is 24×24 (only the inline and equivalent exemptions apply). When extended targets sit closer than 12px, the extension presses into each other — fall back to the real size. Checkbox / Radio / Switch hit area is the label line box, never an enlarged hidden input. Buttons are hit-area-as-box (`min-h-control min-w-control`) with no outer margin. Inside a connected group or connected shell, inner parts yield to the shell (`min-height: 0` + `align-self: stretch`). Input hit area is the shell itself (`min-height: var(--height-field)`); the status line below the field takes the same floor so replacing the description does not jump the rhythm. No per-component `data-size` ladder.
8. Optical corrections: concentric radius = outer radius − outer padding − outer border width; only genuinely nested layers (a card inside a panel, an attachment block inside a field) use it — siblings take their own tier. Icon and text in one row align by visual weight (`items-center` is geometric; when the glyph baseline and icon box differ, the skin fixes the icon box, not a consumer margin).

## Elevation & Depth

1. Shadows are strictly tiered and paired with radii; four semantic tiers live in `--elevation-*`: `faint` (sm, hairline elements, tiny placeholders), `subtle` (sm, small tags, compact inline controls, light hover), `base` (md, buttons, inputs, standard cards at rest), `elevated` (dialogs, drawers, overlays, top-level panels); a fifth `--elevation-pressed` is the pressed inner shadow for components only. The factory answers the pure-ink engine: one ink source `--shadow-ink` (slate-900 `oklch(20.8% 0.042 265.755)` by day and night), day concentrations 5/6/4, 8/6, 10/6, 10%, night the same shape ×5 (clamped ≤ 75%), ink never inverts; soft diffusion, never sharp. No invented tiers and no arbitrary shadows. `shadow-hint` (Tooltip / Toast) answers the `elevated` value, no fifth tier. `shadow-checked` / `shadow-unchecked` (Radio / Checkbox / ColorSwatch) are blur-0 double rings, not shadows — same geometry and footprint in every scheme, they take no shadow tier.
2. Focus (mechanism values `--focus-*`): 1px outline plus a 3px 50% glow, both reading `primary` in day and night; invalid / destructive switch to `text-destructive-independent` in both tiers, same shape. Zero-gap grid controls (calendar day cells) use the inset variant `focus-ring-inset` (negative `--focus-offset`, `--focus-glow-inset`) so the focus footprint stays inside the control box. There is no global `:focus-visible` fallback — every focusable element wears `focus-visible:focus-ring` explicitly (destructive elements wear `focus-ring-destructive`); an inner element without it has no ring. The ring is a scheme mechanism; skins wear the role class and never paint the ring themselves. Controls already wearing the double ring (Checkbox / Radio / ColorSwatch / CardSelect) take `focus-ring-halo`: 1px outline only, offset `--focus-offset` + 4px, leaving the state ring intact with a 2px gap.
3. Border system (the hairline is the only width): neutral components default to `var(--border)`; brand interactive components use the brand palette. The canonical input form is border + `base` shadow as a set — a border is never left bare. Bare borders go only to micro indicators (Checkbox / Radio / Steps markers), dashed placeholders, structural dividers, and panels embedded inside overlays.
4. Border and shadow are exclusive: a bordered box with a large shadow is a Ghost card — change it on sight.
5. Controls on a borderless host must carry their own border; inline controls inside an already bordered host use text or filled form only.
6. Containers own their boundary, hosts reset it: containers that can stand alone (list viewports, collapse roots, cards, overlay panels) declare their border in the scheme; embedding hosts reset it (no border, no radius). The business-side switch is `data-border="none | solid"`.
7. Scrollbars: one 6px always-visible classic scrollbar — `::-webkit-scrollbar` width 6px, thumb `var(--border)`, transparent track and corner, hidden arrow buttons; the Firefox lane (`@-moz-document`) answers standard properties `thin` + `var(--border)`. Standard properties must not appear in Chromium (a non-initial value discards the webkit styling and degrades to auto-hiding overlay scrollbars). Components never set scrollbar styles.
8. Tracks: the track family reads shared derived tokens, not `muted`, in two forms — **surface tracks** are grooves (`--track`, derived `oklch(from var(--background) calc(l - 0.09) c h)`): Slider default fine track and thick cell track, Progress / Meter / MeterGroup unfilled bed, Switch track use `bg-track`, and area tracks stack `shadow-track` (`box-shadow: var(--track-inset)`, ink 30% mix) for the double recess; Switch and Slider cell tracks already carry `shadow-frame` and skip `shadow-track`. **Line tracks** are step lines (`--track-line`, day `l - 0.16`, night `l + 0.18`): Toc rail edge `border-l-track-line`, Toc progress ring `stroke-track-line`, FloatingToc bar `bg-track-line`, Steps unfinished connector `bg-track-line`, Tree branch `before:bg-track-line` — no border or inset, only value separation. Filled parts, thumbs and markers answer `primary`. Disabled tracks switch to `bg-disabled` + `text-disabled-fg` without `shadow-track`. LineChart track lines read the `border` wire. `bg-track` / `bg-track-line` establish no text pair; labels beside tracks read `typo-secondary`. Skeleton blocks read the shared derived `--skeleton` token (`bg-skeleton`, a fixed 10% mix from `muted` toward `muted-fg`), not `muted`.
9. Surface and ink pairings: every background pairs with its own foreground — `background→foreground`, `card→card-fg`, `popover→popover-fg`, `muted→muted-fg`, `accent→accent-fg`, `primary→primary-fg`, `disabled→disabled-fg`, the semantic four → their `-fg`; `-hover` backgrounds reuse their family's `-fg`. Never use the same role for both — `bg-primary` never pairs with `text-primary-independent`; `bg-accent` on hover always carries `text-accent-fg` in the same string. Role tokens come in three layers: `<role>` background, `<role>-fg` ink only on that role's surface, `<role>-independent` text-only colour (re-picked by day / night, AA on the canvas). Never write bare `text-<role>` without `-fg` or `-independent`. On the canvas: body text `foreground`, secondary text `typo-secondary`, disabled ink `disabled-fg`; `muted-fg` is never a generic grey text colour; bare input placeholders read `placeholder:text-inherit`.
10. Layering: the two resting tiers stay `muted` (base, local containers) and `background` (reading canvas); static blocks never take `accent`, `accent` / `accent-fg` appear only on hover. `primary` marks active and primary action; tracks reveal through `border`, no 3:1 is required between the two tiers. Ownership: page-level bars and repeated row slots belong to the base `muted`; main content and clickable control containers belong to `background`; overlays and cards read `popover` / `card`. Text-type controls (text buttons, segment items) paint no surface of their own and follow the host.

## Motion

1. Motion personality: quiet. Allowed moves are fades, displacement and dimming (`lift` / `crush`) and collapse / expand; no bounce, rebound, velocity sensing or theatrical entrances (lattice waves and swaying stay out of this scheme). Transitions animate only transform, opacity and colour (the `--transition-frame-properties` list); layout properties are banned — the only exception is collapse height (`grid-template-rows` technique, collapse / tree only, with the duration tier).
2. Three duration tiers in `--duration-*`: `sm` 150ms, `md` 300ms, `lg` 500ms; micro-interaction default `--transition-duration-frame` 150ms (the `motion-frame` bundle reads it); easing is always `ease-frame`. Tiers follow magnitude: micro feedback → smallest, small transition → middle, large transition → largest. No raw durations or raw easings (`duration-150`, `ease-[ease]` bypass the reduced-motion contract).
3. Pressing has one entry: the `crush` utility (translate to zero + `brightness(0.95)`, inner shadow follows after `--press-inset-delay` 80ms); never hand-write `translate-(--translate-crush)` without the dimming.
4. Hover shadows run two lanes: buttons do not rise (`shadow-frame-hover` stays at rest tier; feedback is a half-step lift or crush); containers and interactive cards rise one tier (`shadow-block-hover` = elevated). Small controls such as slider thumbs and dialog close buttons behave like buttons and never rise to elevated on hover.
5. Motion is interruptible: a new input redirects or cancels an animation, reversing from the current visual position — never queue or gate with `isAnimating`. Multiple elements entering together share one tier with staggered delays whose total ≤ one tier duration. Auto-playing decoration must stop under reduced motion and the motion switch.
6. Reduced-motion contract: `prefers-reduced-motion: reduce` or `data-motion="reduce"` zeroes all duration tokens and clamps CSS animations to 1ms; JS motion reads `useMotionPreference`. Any duration that bypasses the tokens bypasses the contract.
7. Opacity exemption list (the only five in the scheme): the `border` token's own 50% wash, hover reveal transitions 0↔100 (tooltip, toast close, field hints), scrim fades (scroll-shadow canvas fade), chart data encoding (`fill-opacity` and dimming in donut / radar — charts use transparency as a medium), and the calendar outside-month day text at 50% (`text-foreground/50`, text alpha, measured ≈ 3.7:1 on the canvas, an accepted trade-off). Every other weakening state pairs `foreground` / `muted-fg` with the background or uses a shape difference (strikethrough, colour change) — never opacity.

## Shapes

1. Four radius tiers plus capsule, always paired with the shadow tier: `sm` 10px inline tags; `md` 12px inputs and field-family triggers; `lg` 14px standalone block cards and overlay shells; `xl` 18px large cards; `full` decorative circles (timeline dots, badge dots); `pill` capsules (progress bars, switch tracks, radios — shape-semantic lane; buttons stay on the radius ladder, they do not become circles; shape-semantic controls follow the scheme radius and answer 0 in a square scheme).
2. This scheme remaps the ladder to a soft sequence: `xs`/`sm`/`md`/`lg`/`xl` = 6/10/12/14/18px with factory base 12px; derived from a single `--radius-md` with small differences — xs −6, sm −2, lg +2, xl +6 (span 8px); `@theme` declares the radius tokens explicitly. Use only these tiers: `2xl` / `3xl` / `4xl` belong to other design languages and never appear here. `rounded-full` cannot be answered to 0, so capsules write `rounded-pill` and let the scheme answer.
3. Connected control groups (joined input + button) flatten the inner corners to 0, keeping only the end caps.
4. Track family (slider / progress / switch): radius always `pill`, no extra stroke, flat fill; the unfilled bed uses `bg-border` contrast line, fill uses `primary`; tracks are continuous bars — no lattice cells in this scheme.

## Decoration

1. Decoration may exist but never floats outside the token system: gradients, glows, noise, shaders and dynamic backgrounds all answer to tokens. The six boundaries: **position** — decoration never enters a readable content box (page-level bottom layers, whitespace areas, explicit display zones only; never under text with text-shadow rescue); **parameters** — intensity, speed, colour and size all come from tokens (gradients use the `gradients:` YAML and `--fill-*`), no raw angles, stops, durations or colours; **readability** — contrast after overlaying still meets the floors, and when they conflict, dial decoration down, never text; **gradient quality** — long gradients interpolate in oklab / oklch, add noise when needed and insert intermediate stops when adjacent stops differ too much in lightness; **budget** — shaders and canvases are scoped and resolution-limited, stop off-screen, one heavyweight decoration per screen, CSS gradients whenever they suffice; **reduced motion** — dynamic decoration obeys `prefers-reduced-motion` and root `data-motion`, degrading to a static frame rather than disappearing.
2. Decoration never carries meaning: states, hierarchy and selection are carried by palette and shape. Self-check: turn decoration off completely — information and available actions must be identical.

## Components

1. Components own no colours and no sizes — they pick tiers: colours from the `colors` semantic names, radius from the Shapes tiers, spacing from the numeric scale, hit areas at the control tier (36px desktop, 44px coarse). Per-component props and variants are documented by the component docs and the installed skin source. The exact class string a component wears lives in the installed skin file — default `src/ui/litefy/skins/<name>.tsx`, path from `litefy.json` `skins.path`; read that file when you need the concrete classes; this section states the rules every component follows.
2. Universal component rules (all skins):
   - Values resolve to tokens or named tiers: no literal colours (`#hex`, palette classes), no arbitrary shadows (`shadow-[…]`), no invented shadow / radius / spacing tiers. Semantic colours state status only.
   - Defaults change only through explicit props or override channels; never mutate underlying global styles implicitly.
   - Icons come only from the installed icon library; no emoji as icons. No gradient text, gradient buttons or decorative colour blocks (the neon scheme owns its gradient fill lane separately).
   - Finished component or parts, pick one: never put a component's own parts inside it (Dialog already ships its close button); no Tabs inside Tabs; no Drawer / Popover posing as a sidebar.
   - Static, non-interactive content never gets hover motion.
   - Field affix slots (`prefix` / `suffix`, `leading` / `trailing`) never get hover feedback: nothing inside them uses `hover:` variants; affix controls keep pointer cursor and focus only.
   - Never use descendant selectors (`[&_svg]:size-*`) to size consumer-provided icons (`leading` / `trailing` / `icon` / `prefix`); a skin's own icon box uses `size-*` tiers. Skins carry no positioning classes unless the component itself renders an out-of-flow child (hit-area pseudo-element, absolutely positioned slot) — write them as plain variant classes so consumer positioning wins.
   - Reuse before inventing: a string matching an existing variant (text button, icon button, destructive button) references the existing variant (`buttonVariants`) and layers only the differences.
   - Vertical rhythm by layout form: row lists (menu / list / settings rows) use `not-last:border-b-hair` plus `py-snug` to carry the hit area and never insert `gap-y` (that breaks dividers and creates dead zones); card "text + control" stacking is carried by line-height tiers and small block margins (`[&>*+*]:mt-1`); grouping is carried by dividers and group eyebrows, not whitespace; non-row widgets may use gaps on both axes; containers (card, dialog) ship a default vertical gap (`gap-4`) — consumers do not add it.
   - Group labels (menu / list group eyebrow): `font-mono font-strong` + `tracking-label` + `case-label` + `text-muted-fg`, `py-snug text-sm leading-5` matching row rhythm — distinguished by family and weight, not size.
   - Overlay widths run two lanes: y-anchored panels (open up or down from the trigger) match the trigger width exactly (`data-float-match-width`, Select / Combobox / ComboboxField); x-free panels are not width-locked and use a fixed tier (DropdownMenu / ContextMenu / Menu submenus `w-48`).
   - State tiers are written in pairs: changing the background tier writes the paired foreground in the same string — `hover:bg-accent` always with `hover:text-accent-fg`, `data-[active]:bg-primary` with `data-[active]:text-primary-fg`. Filled states stay on their family's `-hover` tier.
   - Stacks of connected items do not each carry a shadow: one projection belongs to the group root and dividers separate items; want independent projections, break the stack with spacing.
3. Component short bars for this scheme (components that do not own a scheme-level override simply follow the universal rules above and their installed skin):
   - **Input / Select trigger / field shell**: `background` + `foreground`, `md` radius + `base` shadow, `--height-field` floor. The shell carries the whole face on `bg-background` with `text-foreground`; the inner input, value area and textarea are transparent inside it and inherit the shell's text tier (placeholders `placeholder:text-inherit`). No inner `bg-background`, no concentric inner radius; `--radius-field-inner` remains only for NumberStepper end caps. Field shells carry no padding-well (removed, 0 in every scheme).
   - **Card**: `background` + `foreground`, `lg` radius, box padding `p-4` (fixed tier; size differences ride the radius tiers), fluid width. Interactive cards may lift and rise one shadow tier on hover; static cards never get hover motion.
   - **Overlays** (Dialog / Drawer / Menu / Popover / Tooltip / command palette): `popover` surface (shadcn alias, same value as the canvas, separated by border and shadow) + `foreground`, `lg` radius + `border-frame` stroke + `elevated` shadow — overlays always wear a frame; no unframed overlay family. Light overlays (Tooltip, Toc floating label) follow their own tier.
   - **Bar-form containers** (topbar / sidebar / footer / hero): `muted` + `muted-fg`, separated by boundary lines, no shadow.
   - **Status blocks and status tags**: static background `<status>` (50 day / 600 tint at 20% night), ink `<status>-fg` (800 day / 300 night) and `<status>-border` stroke (200 day / 900 night); graphic fills — meter / progress fills, trend area / bars and status dots — read `<status>-fill` (400 day / 500 night), never the 50 background tier; standalone status text, icons and borders on the canvas read `text-<status>-independent` / `border-<status>-independent`; status colours appear only for status — never decoration, never large backgrounds.
   - **Toc**: the 80rem long-form split belongs to Toc alone and does not consume the three Layout breakpoints.
   - **Avatar**: radius follows the scheme ladder (`rounded-md`, 12px here). **SwipeActions**: row body is a square track surface (same as Banner), no radius.
   - **Segmented / Toggle / primary tabs**: active item `bg-primary text-primary-fg`; hover rows `hover:bg-accent hover:text-accent-fg`; reading-surface activation (toc / tree / listbox) uses the marker + `text-primary-independent` treatment.
4. Layering: `muted` is the only base surface, `background` the reading canvas; static blocks never take `accent`; overlay panels use `background` (alias `popover`) and separate by scrim or shadow. Recess: there is no separate inset colour tier; tracks read the `border` line.

## Do / Don't

1. **Brand colour is scarce**: one primary action per screen; `primary` never fills large areas; status colours state status only — never decoration, never hierarchy.
2. **Shadow tier and radius tier come as a pair** (overlay cards are the named case: `lg` radius with `elevated` shadow — elevation is carried by the shadow and the radius follows the base); border and shadow are exclusive — "border + large shadow" is a Ghost card and changes on sight; a static card with hover motion is banned too.
3. **Keep the focus ring as drawn** — it is the accessibility floor. Never `focus:outline-none` without a replacement ring; never hand-write focus / disabled / hover / press styles.
4. **Day and night mirror the same semantics**; the night tier expresses depth by lifting surfaces and rings, never white blurred outer glow.
5. **Hierarchy is never opacity or grey text**: non-current weakening (hidden legend, de-emphasised icon) pairs `foreground` / `muted-fg` with the background or uses a shape difference — opacity appears only in Motion §7's exemption list (calendar outside-month day).
6. **No literal colours, arbitrary shadows, invented tiers, emoji icons, gradient text or decorative colour blocks; no descendant sizing of consumer icons; no nested misuse of finished components** (Tabs in Tabs, Drawer / Popover as a sidebar). Gradient text is banned everywhere outside an explicitly documented text-fill token.
7. **Hit areas and keyboard**: never shrink below the control tier (36px desktop, 44px touch; 24×24 hard floor); hover is never the only entry to an action; every focusable element keeps its focus ring; every text input is ≥ 16px on small screens.
8. **Decoration never carries meaning**; turn decoration off and the page's information and actions must not change.
9. Delivery self-check: swap in example content and the page still reads as minimal at a glance — **greyscale + one brand colour + hairline borders + diffuse soft shadows + large radius ladder**; no element steps outside the numeric spacing scale or the four shadow tiers; switching day / night shows no breakage. Restraint is not emptiness: density comes from type and whitespace, not from fading elements — better one colour fewer than one state fewer.

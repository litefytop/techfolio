---
name: litefy
description: Litefy UI — React component library distributed as source files. Read this skill before creating or editing Litefy components, and whenever the user asks to update Litefy.
---

# Litefy UI

Litefy copies component skeletons, skins, hooks, utils, and a stylesheet into the project (see `litefy.json`; default root `src/ui/litefy/`). Installed files belong to the project and may be edited by hand — structural changes should go through the CLI. The installed Litefy version is the root `version` field in `litefy.json`.

## Consume what is installed

- `litefy.json` lanes are the inventory: `components.installed`, `utils.installed`, `skins.installed`, `styles.installed`, plus the project-wide `scheme` and `iconLibrary` picks.
- Reuse installed parts before suggesting new code. Add missing parts with `npx litefy add <name>` — it installs the skeleton together with its skin and resolves dependencies. Never copy files manually from GitHub; installs must run through the CLI so barrels and records stay consistent.
- "Missing" means missing from the installed inventory AND the registry: before hand-writing any interactive element, check the registry (https://litefy.top/r/registry.json) and run `npx litefy add <name>` when the shape exists. Common misread: Input's `type` whitelist (`text | email | url | tel | search`) is deliberate — password fields are their own component (`password`, with the visibility toggle) and one-time codes are `input-otp`. Never hand-write them.
- Available entries: https://litefy.top/r/registry.json

## Usage references

This skill is the home of Litefy usage. Read the file that covers the task before generating UI; the site pages are demo and API reference, they do not carry the usage rules.

- `usage.md` — cross-component defaults: composition, container selection, placement, variants and states, choice controls, field label layouts, tokens, accessibility floor.
- `references/actions.md` — button, toggle, segment, chip group, menu, nav bar, swipe actions.
- `references/forms.md` — form and field mechanics, every input and picker, choice controls, upload, transfer, tree, list box.
- `references/navigation.md` — tabs, breadcrumb, page nav, pagination, pager, steps, toc, sidebar, separator, collapse and disclosure.
- `references/data.md` — list, table, data table and its filter panel, timeline, chat and AI task rows.
- `references/feedback.md` — callout, toast, banner, progress and meters, count up, content transition, badge, avatar, image, masonry, watermark.
- `references/overlays.md` — dialog, drawer, popover, tooltip, dropdown menu, context menu, command palette, and the placement rule.
- `references/charts.md` — the SVG chart family: line, bar, donut, radar, heatmap, treemap, funnel, gauge, sparkline, diverging bar, dual axes, waterfall, legend.
- `references/utilities.md` — pure class names: `typo-*` / `typography`, `card` / `card-button`, `chip`, `kbd`, `paper-*`, `texture-*`, `capsules`.
- `references/templates.md` — whole-page compositions pulled with `npx litefy add templates/<slug>`.

Each reference states when to use a part, its variants and states, and the traps. The developer's own decisions always win; these notes apply when the developer has not specified how to build the UI.

## Core defaults

- Compose installed components instead of hand-written HTML + Tailwind; pick either finished components or low-level parts, never both, and never put a component's own parts inside it.
- Document flow is the default. A modal only interrupts a task the user must finish or abandon; a popover only holds controls in persistent compact chrome (topbar, sidebar) that apply immediately and globally.
- Import finished components from `@/ui/litefy/skins` (`data-variant` only works there), skeletons from `@/ui/litefy/components`.
- Button variants: primary carries priority, destructive marks high-risk actions only; outline is standalone (topbar, sidebar); text is used inline wherever the same row contains text (table row actions, pagination).
- Field labels: vertical (default) for form-only pages; horizontal in height-constrained layouts (query form above a table); cell for single-line narrow list rows.
- Static content never gets hover; a clickable card is a native button or link on `card` + `card-button`.
- Semantic tokens only (`bg-background`, `text-primary`); never hard-code color values; visual values come from the scheme's design.md.
- Keep the scheme focus ring (`focus-visible:focus-ring`) and the 44px hit area (`min-h-control`); give icon-only controls an `aria-label`.
- Start from the template that matches the scenario (`references/templates.md`) instead of inventing a layout.

## Documentation

- Structure docs (headless API, slots, a11y): index at https://litefy.top/en/llms.txt, full text at https://litefy.top/en/llms-full.txt, single pages at https://litefy.top/en/docs/<slug>.md (use /zh/ for Chinese).
- Look reference per style scheme: https://litefy.top/r/app/ui/schemes/<scheme>/design.md
- Headless project (no `scheme` in litefy.json): structure docs only — ignore design.md; pure-style components (callout / card / badge) are unavailable.
- Project with a scheme: structure docs plus that scheme's design.md.

## Updating

When the user asks to update Litefy ("update litefy ui", "升级 litefy"):

1. Run `npx litefy update`. It re-pulls every installed file at the latest version, rewrites this skill, and prints the changelog sections between the old and new versions.
2. Check the printed migration notes against the project code — imports, usages, class names — apply what applies, and report what changed and what needs manual attention.

If `litefy.json` is missing, run `npx litefy init` first (interactive: icon library and style scheme are one-time project picks).

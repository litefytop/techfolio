# Templates

Ready-made whole-page compositions. Pull one with `npx litefy add templates/<slug>` and copy it instead of inventing a layout: the file lands in the templates lane as `<slug>.tsx`, dependencies resolve through the CLI, and the source is the single reference for how the parts are wired.

Each entry below states the reading task the template answers. Match the task, not the surface look.

## Records and lists

- `article-list` — articles, posts and news feeds: `List` with the `media` / `meta` / `heading` / `description` / `footer` / `time` slots; thumbnail beside a stacked text block. The reference for any static record list.
- `download-list` — a GitHub-style release assets panel: collapsible Assets section over divider-separated `List` rows with underlined file links, sha256 and a reactions row.
- `app-gallery` — a catalog of installable objects (app store, plugin directory, download gallery): card-grid cells, each an image tile on a dominant-color backdrop with a short label and an outline chip action. Not a `List`.

## Pages

- `settings` — a flat settings page: grouped preference sections in document flow, no modal and no decorative card wrapper.
- `settings-panels` — the same preference content as separate panels, for when the settings need distinct surfaces.
- `settings-dialog` — the desktop-app settings modal: a section rail beside grouped preference rows, rendered in its open state over a dimmed canvas; for apps whose preferences open in place from compact chrome instead of a dedicated route.
- `login` — the sign-in interruption: a Dialog (or dedicated route) that must be finished or abandoned before returning.
- `pricing` — plan comparison with tiers and a primary action per tier.
- `dashboard` — the generic dashboard shell: summary stats, one main chart, supporting blocks.
- `dashboard-analytics` — traffic and funnel analytics: charts as the primary content.
- `dashboard-finance` — finance overview: balances, trend charts and transaction rows.
- `admin` — the admin shell: sidebar navigation plus a data-table work surface.

## Marketing and editorial

- `editorial` — editorial layout for narrative pages: text-led, with a measure around `max-w-[40em]`.
- `f-pattern` — a page laid out for the F-shaped scan: strong left column of headings and short blocks.
- `swiss-grid` — a strict grid composition for structured, high-density content.
- `bento-grid` — mixed-size tiles for feature highlights and landing sections.
- `center-stage` — one centered focal element with supporting content around it.
- `hero-split` — a split hero: copy on one side, media or a product surface on the other.

## Rules

- Start from the template that matches the task, then check the result against the cross-component defaults in `usage.md`.
- Page width follows the page type: text-led pages keep the reading measure (`editorial`), while dashboard, chart and table pages (`dashboard`, `dashboard-analytics`, `dashboard-finance`, `admin`) run full width; tables fit the host width without horizontal scrolling — never wrap a data page in the reading measure.
- A template is a composition, not a component: copy its file and adapt data, do not import the template as a unit.
- If the task is a different reading task from any template above, compose from the components — never reshape a template into something it is not.

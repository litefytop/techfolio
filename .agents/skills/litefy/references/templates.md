# Templates

Ready-made whole-page compositions. Pull one with `npx litefy add templates/<slug>` and copy it instead of inventing a layout: the file lands in the templates lane as `<slug>.tsx`, dependencies resolve through the CLI, and the source is the single reference for how the parts are wired.

Each entry below states the reading task the template answers. Match the task, not the surface look.

## Layouts

- `bento-grid` — mixed-size tiles for feature highlights and landing sections.
- `f-pattern` — a page laid out for the F-shaped scan: strong left column of headings and short blocks.
- `editorial` — editorial layout for narrative pages: text-led, with a measure around `max-w-[40em]`.
- `swiss-grid` — a strict grid composition for structured, high-density content.
- `hero-split` — a split hero: copy on one side, media or a product surface on the other.
- `center-stage` — one centered focal element with supporting content around it.

## Sidebars

- `app-shell` — the collapsible sidebar shell: a muted `Sidebar` with a brand block, a `Tree` navigation and a footer account cell (`Avatar` + name/email + `DropdownMenu` whose text trigger spans the whole cell), with the content pane beside it; the sidebar folds away on narrow screens and a compact top bar avatar opens the same account menu.
- `conversation-sidebar` — a chat workspace with a conversation history sidebar: a `Sidebar` holds New chat and time-grouped `ConversationItem` rows (title, time, one-line summary, row action); the sidebar toggles in normal flow so the message pane expands or recedes, with the active thread shown as a `Chat` stream.
- `docked-sidebar` — the non-collapsing sidebar: the collapsible shell's sidebar kept unfolded — a muted `Sidebar` with a brand block, `TreeList` navigation (all groups stay visible, no folding) and a footer account cell (`Avatar` + name/email + `DropdownMenu`) stays beside the content pane at every width; on narrow screens the layout stacks instead of folding the sidebar away or swapping in a top bar menu.

## Dashboards

- `dashboard` — the generic dashboard shell: summary stats, one main chart, supporting blocks.
- `dashboard-analytics` — traffic and funnel analytics: charts as the primary content.
- `dashboard-finance` — finance overview: balances, trend charts and transaction rows.

## Tables

- `filter-table` — a clinical workbench-style lookup page in one framed container: a labeled Patient search field plus status / department bar above a multi-column lab request table (accession, patient, sex, type, panel, department, specimen, priority, requested date, doctor, reviewer, status, actions). Less-used fields sit in a `Collapse` labeled More filters with `reverse` (the panel opens above the trigger, so the trigger drops to the bottom and the form stays continuous when expanded) and expand into a top-label form; Reset and Search submit / clear the filters. The table shows status `chip`s, inline text actions, an empty state and a `Pagination` footer with a result count.
- `filter-table-floating` — the same clinical workbench lookup page with floating form labels: every field uses `labelPlacement="floating"` (labels sit inside the controls) with tighter field row gap and padded panel so focus rings are not clipped; the filter logic, columns, status chips, actions and pagination match `filter-table`.

## Content

- `article-list` — articles, posts and news feeds: `List` with the `media` / `meta` / `heading` / `description` / `footer` / `time` slots; thumbnail beside a stacked text block. The reference for any static record list.
- `download-list` — a GitHub-style release assets panel: collapsible Assets section over divider-separated `List` rows with underlined file links, sha256 and a reactions row.
- `app-gallery` — a catalog of installable objects (app store, plugin directory, download gallery): card-grid cells, each an image tile on a dominant-color backdrop with a short label and an outline chip action. Not a `List`.

## Settings

- `settings` — a flat settings page: grouped preference sections in document flow, no modal and no decorative card wrapper.
- `settings-panels` — the same preference content as separate panels, for when the settings need distinct surfaces.
- `settings-dialog` — the desktop-app settings modal: a section rail beside grouped preference rows, rendered in its open state over a dimmed canvas; for apps whose preferences open in place from compact chrome instead of a dedicated route.
- `admin` — the admin console: top bar plus a vertical section rail switching a members `DataTable` work surface (role filter, pagination), a roles matrix and an audit log.

## Marketing and auth

- `pricing` — plan comparison with tiers and a primary action per tier.
- `login` — the sign-in interruption: a Dialog (or dedicated route) that must be finished or abandoned before returning.

## Rules

- Start from the template that matches the task, then check the result against the cross-component defaults in `usage.md`.
- Page width follows the page type: text-led pages keep the reading measure (`editorial`), while dashboard, chart, table, admin and sidebar pages (`dashboard`, `dashboard-analytics`, `dashboard-finance`, `admin`, `filter-table`, `app-shell`, `conversation-sidebar`, `docked-sidebar`) run full width; a page that contains a table is exempt from the reading measure even when the rest of the page is prose, and tables fit the host width without horizontal scrolling — never wrap a page with a table in the reading measure.
- A template is a composition, not a component: copy its file and adapt data, do not import the template as a unit.
- If the task is a different reading task from any template above, compose from the components — never reshape a template into something it is not.
# Utility classes

Pure class names — no install, no component, no interaction. They ride on the scheme stylesheet; write them on native elements and pair the colors yourself.

## Typography — `typo-*` and `typography`

- Single element: put one `typo-*` class on it. Region: put `typography` on a container and the scheme typesets its headings, paragraphs, lists, quotes, inline code and links; descendants opt out with `not-typography`.
- `typo-h1` … `typo-h6`, `typo-body`, `typo-quote`, `typo-list`, `typo-code`, `typo-link`, `typo-inline-link`.
- Display classes stand alone and never enter a reading region: `typo-headline` (one hero per screen, viewport-clamped) and `typo-kicker` (the line above it).
- Single-mount classes paint the same as inside a region; block spacing and measure stay with the consumer (`gap-*`, `max-w-[40em]`).
- `typo-link` is the navigation link (no resting underline, underline on hover, trailing arrow); `typo-inline-link` is the body inline link (underline always, one step heavier on hover). Do not hand-write link decoration.

## Card — `card` and `card-button`

- `card` on a native element gives the frame: block, full width, `--radius-lg`, hairline border, block shadow. Colors come as a pair — `bg-card text-card-fg`.
- A static card takes no hover, no pointer cursor and no motion.
- A clickable card is a native `button` / `a` wearing `card` + `card-button`: lift on hover, focus ring, flatten on press. `data-variant="text"` drops face, edge and shadow and adds the border on hover.
- Content sizes: `sm` = `max-w-80` with `p-3`, `md` = `max-w-96` with `p-6`, `lg` = `max-w-112` with `p-6`, `xl` = `max-w-128` with `p-8`; the inner stack uses `flex flex-col gap-3/4/5/6`.
- CardSelect and PreviewCard reuse the same `card` frame.

## Chip — `chip`

- Inline label shell for states, categories and counts: `min-h-5`, `rounded-sm`, control border, `px-2`, `gap-1`, `text-xs`, no wrap, no underline.
- Color is a paired class string; the seven presets are surface (`bg-background text-foreground`), primary, outline (`bg-transparent text-foreground`), success, warning, destructive, info — recolor by swapping the pair, never the shape.
- Truncation and width are the slot's job (`max-w-40 shrink-0 overflow-hidden text-ellipsis`).
- A clickable chip is a text button wearing `chip`, not a raised button.

## Kbd — `kbd`

- Keycap for shortcut copy, on the native `kbd` element: h-5 / min-w-5, frame border, small fixed radius, mono small text, subtle shadow.
- Colors: resting `bg-muted text-muted-fg`; disabled uses the `disabled` pair.
- Hint-only keycaps hide on coarse pointers and below 40rem (`pointer-coarse:hidden max-sm:hidden`).

## Paper — `paper-*`

- Real print sheets on native elements: `paper-a3` / `a4` / `a5` / `b4` / `b5` / `jis-b4` / `jis-b5` / `letter` / `legal` / `tabloid`, each with a `-landscape` form; `paper` alone gives the sheet look and padding without a size.
- Always white with black ink, on screen and in print. A sheet is a closed physical box: to change size, change the class — never narrow it with `w-full`; content growth uses `min-height`; one element per page with `break-after: page` on all but the last.
- Stack `paper-mono` on any paper class (`paper-a4 paper-mono`) to flatten everything inside the sheet to white paper with black ink — token colors, gradient fills, textures and shadows drop out and every surface reads pure black on pure white, never gray; bitmaps and JS-painted canvas/SVG palettes grayscale instead, on screen and in print alike. Opt-in: plain paper keeps colored content for color printers.
- Print CSS declares only `@page { margin: 0 }`; never `@page size` (Chromium locks the dialog's paper and orientation through it).
- Typography inside comes from `typography` / `typo-*`.

## Texture — `texture-dots` / `texture-grid`

- Tiled pattern on any `bg-*` surface: `texture-dots` (one dot per `--texture-pitch` cell) and `texture-grid` (one line per axis per cell).
- Ink reads `--texture-ink`, density `--texture-pitch`, both overridable inline.
- Painted on a `::before` overlay, so it stacks on any background and clips to the border radius. Do not use it on a target that already owns a `::before`; move the textured container out when it must sit under a floating layer.

## Skeleton — `skeleton`

- Loading placeholder pulse: motion-safe `animate-pulse` timing answered by the scheme, no interaction of its own.
- `bg-skeleton` is the shared derived skeleton surface (a fixed step from `muted` toward `muted-fg`); never use `bg-muted` for placeholders.
- Always pair with the surface and shape classes the placeholder needs, usually `bg-skeleton rounded-md` (the default loading layer of `Avatar` / `Image`); width, height and radius follow the content being replaced.

## Capsules — `capsules`

- Joins sibling elements into one compact bar: zero gap, whole-group shadow on the shell, middle children lose all corners, first and last keep their outer side, seams overlap one border.
- Children keep their own face and colors (the demo uses outline buttons); shadows and hover lift on children are suppressed.
- Write `role="group"` and the accessible name yourself on the native container.
- Icon children break the end cap arc; assemble a smaller radius at the call site for those.

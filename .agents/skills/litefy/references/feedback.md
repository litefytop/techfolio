# Feedback and media

## Banner

- Data-driven announcement bar that scrolls automatically.

## Callout

- Block-level semantic note; `data-variant` switches the semantic color pair and defaults to `info`.
- `label` replaces the title copy (pass `null` to drop the title row); `iconNode` swaps the whole icon slot.

## Toast

- Global light notice: mount `<Toaster />` once, then call imperatively. Several toasts stack top-center and expand on hover; hovering the viewport pauses every countdown.
- Long messages stay single-line truncated at rest and wrap to the full text while the stack is expanded or the toast is pinned; keep `content` to one short sentence anyway.
- Click a toast (or press Enter / Space on it) to pin it: the countdown bar freezes, the full text stays and the toast is never pushed under newer ones; click again to resume the remaining time. Pinned toasts are not subject to `visibleToasts`.

## Progress

- Purely presentational: it draws the value you pass. Default is a thin inline bar with a trailing percentage, made for cards and list rows.

## Meter

- Read-only gauge: the indicator width carries the value with the current value trailing; bands follow the native `<meter>` rules.

## MeterGroup

- Several items share one track as proportional segments; segment colors come from the palette hook or per-item `color`, and the legend lists dot, name and share.

## CountUp

- Number display that counts from the start value to the target once it enters the viewport, then freezes. Value changes count from the current display value; under reduced motion it jumps straight to the target.

## AnimatedContent

- Content transition container: enters when it reaches the viewport, and swaps children by leaving first and entering next; reduced motion renders directly.

## Badge

- `children` carry the content and `label` overlays a corner badge; `label` is optional.

## Avatar

- Handles loading, success and failure states, with a skeleton and fallback content.

## Image

- Preloads and manages load states: skeleton by default, optional low-resolution progressive source and a full-size zoom target.
- The root needs an explicit size.

## Masonry

- Distributes entries into equal-width columns by measured height; `layout="static"` uses CSS columns instead of measuring.
- Lazy loading is data-layer work through `useLoadMore` (the sentinel advances `items`).
- Lightbox: hand the large URL to Image's `fullSrc` and the whole image becomes clickable with a full-screen layer; `Esc`, background click or the corner button closes it.

## Watermark

- Wraps arbitrary content; tiled text is drawn over it.

## PreviewCard

- Image + Tooltip composition; install resolves the dependency automatically.

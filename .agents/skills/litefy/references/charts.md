# Charts

Shared behavior across the family:

- Chart pages are not width-limited: charts fill their host (`w-full min-w-0`; Sparkline is the fixed-size exception) and the page grid adds columns by breakpoint — never wrap a chart page in the `max-w-[40em]` reading measure.
- Zero-dependency SVG. The viewport width is fixed at 640 and scales with the container; `height` sets the viewport height (default 240).
- Pass `ariaLabel` when the chart carries meaning; without it the svg is marked `role="presentation"`.
- `valueFormatter` formats the readout and defaults to `toLocaleString`.
- `classNames` / `styles` override slot styling; do not restyle internals with arbitrary selectors.
- Readouts follow the pointer only; the legend is the one keyboard path (its items are buttons that toggle series).
- Series colors come from the chart palette hook; never hard-code series colors.

## LineChart

- A line chart on a time axis.
- `type="area"` fills the series to the baseline — use it for cumulative volume.
- A card face is not a variant: add `card`, `bg-card text-card-fg` and `p-4` to `className`; do not stack another card face when the chart already sits in one.

## Bar

- Categorical bars: `categories` plus `series` (`{ label, values, color? }`, values aligned to the categories).
- `stacked` accumulates the series per category with positives and negatives on opposite sides of the zero axis; the hover readout lists category + swatch, series name and value.
- `orientation="horizontal"` turns it into bars whose height grows with the category count.
- `showLegend` defaults to `true`.

## Donut

- Donut with legend by default.
- `variant="pie"` closes the hole and moves the readout below the chart.

## Radar

- Multi-series radar with a clickable legend; hide or restore a series by clicking it.

## Heatmap

- Row × column intensity map: `rows`, `columns`, row-major `values[row][column]`, and `levels` (default 6) for the same-family color steps.
- `min` / `max` set the color mapping bounds; omitted they take the extremes of all finite values.

## Gauge

- Single-value gauge; it answers "how full is it", not a series over time. Use Meter for a linear reading and Progress for a task percentage.

## Treemap

- Area-partitioned composition: share of a whole shown by rectangle area. Use it when the hierarchy matters; use Donut when one level of shares is enough.

## Funnel

- Stage-by-stage conversion; each stage shows its own share.

## Sparkline

- Mini chart for a row or a table cell; it takes the chart palette by default and matches single-series Bar / Donut.
- `tone="current"` follows the host text color; size comes from `className`.
- `tone="trend"` colors by direction — least-squares slope of all points for lines, previous-bar comparison for bars — without annotating text.

## DivergingBar

- Two-sided bars around a zero axis for opposed values; use it when the sign is the story.

## DualAxes

- Two measures on two scales in one plot; keep it to the two axes that genuinely share a domain.

## Waterfall

- Increment/decrement bars: rises use `success`, falls `destructive`; the closing total is colored by the net change from the first segment.
- Only increment segments carry a signed delta label; the total column carries none. Long numbers are elided as a whole and the hover readout shows the current value.

## ChartLegend

- A standalone clickable legend: each entry is a button that hides or restores the series at its index; pointer enter/leave fires `onHover`, and entries hit by `hidden` emit `data-hidden`. Use it when the chart does not render its own legend.
- Swatches come in two shapes: `"line"` for series-style charts (line segments) and `"square"` for categorical charts (pie / donut sectors).

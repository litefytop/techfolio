// 本地适配（勿删，litefy update 后需重打）：/notes 页顶栏是 sticky h-16（64px）——
// 目录栏 sticky top-8→top-20，status 悬浮钮 max-xl:fixed top-4→top-20，避免被顶栏盖住。
import { Toc as TocHeadless } from "../components/toc";
import type { TocProps } from "../components/toc";
import { cn, mergeSlots } from "../utils/cn";

const railClasses =
  "hidden xl:block sticky top-20 self-start w-56 shrink-0 text-sm leading-5";

const titleClasses = "mb-3";

const scrollClasses =
  "relative max-h-[calc(100vh-8rem)] overflow-y-auto border-l-frame border-l-track-line";

const listClasses = "flex flex-col text-inherit";

const itemClasses =
  "relative block py-1 ps-3 text-sm leading-body font-field text-foreground " +
  "hover:bg-accent hover:text-accent-fg " +
  "data-active:text-primary-independent data-active:hover:text-primary-independent data-active:hover:bg-transparent " +
  "data-[depth=3]:ps-6 data-[depth=4]:ps-9 data-[depth=5]:ps-12 data-[depth=6]:ps-15";

const thumbClasses =
  "absolute -left-px top-0 h-full w-0.5 rounded-sm bg-column " +
  "origin-top transition-transform duration-sm ease-frame";

const statusFixedClasses =
  "hidden z-40 top-20 right-4 max-xl:fixed max-xl:flex items-center gap-x-2 " +
  "max-w-[min(16rem,100vw-6rem)]";
const statusClasses = /* @__PURE__ */ cn(
  statusFixedClasses,
  "p-2 px-3 rounded-xl border-frame border-border",
  "bg-background text-foreground text-xs/4 font-field " +
    "cursor-pointer hover:bg-accent hover:text-accent-fg focus-visible:focus-ring",
);

const chevronClasses =
  "size-4 shrink-0 text-inherit transition-transform duration-sm data-[open=true]:rotate-180";

const panelClasses = /* @__PURE__ */ cn(
  "xl:hidden min-w-32 max-w-[min(--spacing(64),calc(100vw_-_--spacing(8)))] max-h-[min(--spacing(96),60vh)] overflow-auto",
  "rounded-xl border-frame border-border p-1 bg-background text-foreground shadow-elevated",
);

const ringClasses = "size-5 shrink-0";

const ringTrackClasses = "fill-none stroke-track-line stroke-1.5";

const ringProgressClasses =
  "fill-none stroke-primary stroke-1.5 " +
  "-rotate-90 origin-center transition-[stroke-dashoffset] duration-sm ease-frame";

const currentClasses = "truncate text-inherit";

const skinClassNames = {
  rail: railClasses,
  title: titleClasses,
  scroll: scrollClasses,
  list: listClasses,
  item: itemClasses,
  thumb: thumbClasses,
  status: statusClasses,
  ring: ringClasses,
  ringTrack: ringTrackClasses,
  ringProgress: ringProgressClasses,
  current: currentClasses,
  chevron: chevronClasses,
  panel: panelClasses,
};

export function Toc({ classNames, styles, ...props }: TocProps) {
  const overridableClasses = { ...classNames };
  delete overridableClasses.rail;
  delete overridableClasses.status;
  delete overridableClasses.panel;
  const overridableStyles = { ...styles };
  delete overridableStyles.rail;
  delete overridableStyles.status;
  delete overridableStyles.panel;
  return (
    <TocHeadless
      {...props}
      styles={overridableStyles}
      classNames={mergeSlots(skinClassNames, overridableClasses)}
    />
  );
}

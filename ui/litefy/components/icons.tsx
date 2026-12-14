import * as React from "react";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowDown,
  IconArrowsUpDown,
  IconArrowsHorizontal,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconChevronsLeft,
  IconChevronsRight,
  IconCircleCheck,
  IconCircleX,
  IconCopy,
  IconDots,
  IconEye,
  IconEyeOff,
  IconGripVertical,
  IconListDetails,
  IconHelp,
  IconInfoCircle,
  IconLoader2,
  IconMinus,
  IconPlus,
  IconRotate2,
  IconSearch,
  IconSparkles,
  IconThumbDown,
  IconThumbUp,
  IconX,
} from "@tabler/icons-react";

/*
 * Icon adapter: @tabler/icons-react implementation of the canonical export
 * list (contract defined in app/ui/components/icons.tsx). Install with
 * `litefy add <component> -i tabler` — the file lands as `icons.tsx`, so
 * skeleton imports (`./icons`) stay untouched.
 *
 * Structure: the shared part below exports the full contract (factories,
 * types, `icons`, `sourceNames`); the glyph section is this library's
 * adapter table — each of the 32 contract glyphs is aliased to its tabler
 * export. Glyphs a library does not have would fall back to inline lucide
 * definitions (same shape as icons-phosphor); tabler covers all 33.
 *
 * Tabler icons default to 24px (stroke 2) instead of the lucide adapter's
 * 16px — size skeleton slots through classNames as needed.
 */

// ——— shared contract: factories & types (identical to the default face) ———

export type IconNode = [tag: string, attrs: Record<string, string | number>];

export type IconProps = React.ComponentProps<"svg">;

export function createIcon(displayName: string, iconNode: IconNode[]) {
  function Icon({
    className,
    children,
    ...rest
  }: IconProps) {
    const a11y = "aria-label" in rest || "aria-labelledby" in rest;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={!children && !a11y ? "true" : undefined}
        className={className}
        {...rest}
      >
        {iconNode.map(([tag, attrs], i) => {
          const { key, ...svgAttrs } = attrs;
          return React.createElement(tag, { key: (key as string) ?? i, ...svgAttrs });
        })}
        {children}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

export function createFilledIcon(displayName: string, d: string) {
  function Icon({ className, children, ...rest }: IconProps) {
    const a11y = "aria-label" in rest || "aria-labelledby" in rest;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="currentColor"
        stroke="none"
        aria-hidden={!children && !a11y ? "true" : undefined}
        className={className}
        {...rest}
      >
        <path d={d} />
        {children}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

// ——— adapter table: 33 glyphs, source = @tabler/icons-react ———

export const ArrowDown = IconArrowDown;
export const ArrowLeft = IconArrowLeft;
export const ArrowRight = IconArrowRight;
export const ArrowUp = IconArrowUp;
export const ArrowUpDown = IconArrowsUpDown;
export const Calendar = IconCalendar;
export const Check = IconCheck;
export const ChevronDown = IconChevronDown;
export const ChevronLeft = IconChevronLeft;
export const ChevronRight = IconChevronRight;
export const ChevronUp = IconChevronUp;
export const ChevronsLeft = IconChevronsLeft;
export const ChevronsRight = IconChevronsRight;
export const CircleAlert = IconAlertCircle;
export const CircleCheck = IconCircleCheck;
export const CircleHelp = IconHelp;
export const CircleInfo = IconInfoCircle;
export const CircleX = IconCircleX;
export const Copy = IconCopy;
export const Eye = IconEye;
export const EyeOff = IconEyeOff;
export const GripVertical = IconGripVertical;
export const ListFilter = IconListDetails;
export const Loader2 = IconLoader2;
export const Minus = IconMinus;
export const MoreHorizontal = IconDots;
export const MoveHorizontal = IconArrowsHorizontal;
export const Plus = IconPlus;
export const RotateCcw = IconRotate2;
export const Search = IconSearch;
export const Sparkle = IconSparkles;
export const ThumbsDown = IconThumbDown;
export const ThumbsUp = IconThumbUp;
export const TriangleAlert = IconAlertTriangle;
export const X = IconX;

export type IconName =
  | "arrowDown"
  | "arrowLeft"
  | "arrowRight"
  | "arrowUp"
  | "arrowUpDown"
  | "calendar"
  | "check"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "chevronUp"
  | "chevronsLeft"
  | "chevronsRight"
  | "circleAlert"
  | "circleCheck"
  | "circleHelp"
  | "circleInfo"
  | "circleX"
  | "close"
  | "copy"
  | "eye"
  | "eyeOff"
  | "gripVertical"
  | "listFilter"
  | "loader"
  | "minus"
  | "moreHorizontal"
  | "moveHorizontal"
  | "plus"
  | "rotateCcw"
  | "search"
  | "sparkle"
  | "thumbsDown"
  | "thumbsUp"
  | "triangleAlert";

export const icons = {
  arrowDown: ArrowDown,
  arrowLeft: ArrowLeft,
  arrowRight: ArrowRight,
  arrowUp: ArrowUp,
  arrowUpDown: ArrowUpDown,
  calendar: Calendar,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  chevronUp: ChevronUp,
  chevronsLeft: ChevronsLeft,
  chevronsRight: ChevronsRight,
  circleAlert: CircleAlert,
  circleCheck: CircleCheck,
  circleInfo: CircleInfo,
  circleHelp: CircleHelp,
  circleX: CircleX,
  eye: Eye,
  eyeOff: EyeOff,
  gripVertical: GripVertical,
  listFilter: ListFilter,
  loader: Loader2,
  minus: Minus,
  moreHorizontal: MoreHorizontal,
  moveHorizontal: MoveHorizontal,
  plus: Plus,
  search: Search,
  sparkle: Sparkle,
  triangleAlert: TriangleAlert,
  close: X,
  copy: Copy,
  rotateCcw: RotateCcw,
  thumbsDown: ThumbsDown,
  thumbsUp: ThumbsUp,
} as const;

export const sourceNames: Record<keyof typeof icons, string> = {
  arrowDown: "ArrowDown",
  arrowLeft: "ArrowLeft",
  arrowRight: "ArrowRight",
  arrowUp: "ArrowUp",
  arrowUpDown: "ArrowsUpDown",
  calendar: "Calendar",
  check: "Check",
  chevronDown: "ChevronDown",
  chevronLeft: "ChevronLeft",
  chevronRight: "ChevronRight",
  chevronUp: "ChevronUp",
  chevronsLeft: "ChevronsLeft",
  chevronsRight: "ChevronsRight",
  circleAlert: "AlertCircle",
  circleCheck: "CircleCheck",
  circleInfo: "InfoCircle",
  circleHelp: "Help",
  circleX: "CircleX",
  eye: "Eye",
  eyeOff: "EyeOff",
  gripVertical: "GripVertical",
  listFilter: "ListDetails",
  loader: "Loader2",
  minus: "Minus",
  moreHorizontal: "Dots",
  moveHorizontal: "ArrowsHorizontal",
  plus: "Plus",
  search: "Search",
  sparkle: "Sparkles",
  triangleAlert: "AlertTriangle",
  close: "X",
  copy: "Copy",
  rotateCcw: "Rotate2",
  thumbsDown: "ThumbDown",
  thumbsUp: "ThumbUp",
};

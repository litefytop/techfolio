import { Popover as PopoverHeadless } from "../components/popover";
import type { PopoverProps } from "../components/popover";
import { buttonVariants } from "./button";
import { cn, mergeSlots } from "../utils/cn";


const triggerClasses = /* @__PURE__ */ cn(buttonVariants.outline, "pure-icon");
const triggerTextClasses = /* @__PURE__ */ cn(buttonVariants.text, "pure-icon");
const triggerDisabledClasses = /* @__PURE__ */ cn(buttonVariants.disabled, "pure-icon");
const triggerTextDisabledClasses = /* @__PURE__ */ cn(buttonVariants.disabledText, "pure-icon");

export const popoverWidthClasses =
  "w-fit min-w-0 max-w-[min(20rem,calc(100vw_-_1rem))]";

export const popoverPanelLayoutClasses =
  "rounded-md border-frame border-border bg-popover text-popover-fg shadow-elevated p-[calc(var(--radius-md)/2)] " +
  "[&>div:has(ol)]:max-h-64 [&>div:has(ul)]:max-h-64";

const panelClasses =
  "max-h-96 rounded-md border-frame border-border " +
  "bg-popover text-popover-fg text-base leading-relaxed shadow-elevated";

const contentClasses = /* @__PURE__ */ cn(popoverWidthClasses, panelClasses, "overflow-auto");

const shellClasses = /* @__PURE__ */ cn(popoverWidthClasses, panelClasses, "overflow-hidden");

const viewportClasses = "max-h-[inherit] overflow-auto";

export const popoverClasses = {
  trigger: triggerClasses,
  content: contentClasses,
};

export const popoverTriggerDisabledClasses = triggerDisabledClasses;

const triggerClassesByState = (disabled: boolean | undefined, text: boolean) => {
  if (disabled) return text ? triggerTextDisabledClasses : triggerDisabledClasses;
  return text ? triggerTextClasses : triggerClasses;
};

export function Popover({ classNames, children, disabled, ...props }: PopoverProps) {
  const textTrigger = (props as Record<string, unknown>)["data-variant"] === "text";
  return (
    <PopoverHeadless
      {...props}
      disabled={disabled}
      classNames={mergeSlots(
        { trigger: triggerClassesByState(disabled, textTrigger), content: shellClasses },
        classNames,
      )}
    >
      <div className={viewportClasses}>{children}</div>
    </PopoverHeadless>
  );
}

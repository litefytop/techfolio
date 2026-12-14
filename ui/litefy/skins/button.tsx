import { Button as ButtonHeadless } from "../components/button";
import type { ButtonProps } from "../components/button";
import { cn } from "../utils/cn";


export const buttonLayoutClasses = "inline-flex items-center justify-center";

export type ButtonSize = "regular" | "compact";

const buttonIconFaceClasses = "control-text motion-frame";
const buttonInlineFaceClasses = /* @__PURE__ */ cn(buttonIconFaceClasses, "[&_svg]:size-4");
const buttonTextLayoutClasses = "h-control gap-x-2 text-nowrap";

export const buttonInlineClasses = /* @__PURE__ */ cn(
  buttonLayoutClasses,
  "rounded-md",
  buttonInlineFaceClasses,
);

const blockMotion = "press-frame";

export const buttonTextFieldClasses = /* @__PURE__ */ cn(
  buttonInlineClasses,
  buttonTextLayoutClasses,
  "max-w-[20rem]",
);

const buttonCompactFrameClasses = /* @__PURE__ */ cn(
  buttonLayoutClasses,
  "rounded-sm max-w-[20rem] h-7 gap-x-2 text-nowrap px-2 [&_svg]:size-3.5",
  buttonIconFaceClasses,
);

export const buttonTextFaceClasses =
  "cursor-pointer text-foreground px-2 " +
  "hover:underline underline-offset-4 focus-visible:focus-ring";

export const buttonTextIconFaceClasses =
  "cursor-pointer text-foreground focus-visible:focus-ring";

export const buttonDangerTextFaceClasses =
  "cursor-pointer text-destructive px-2 " +
  "hover:underline underline-offset-4 focus-visible:focus-ring-destructive";

export const buttonDisabledTextFaceClasses =
  "text-disabled-foreground px-2 cursor-not-allowed";

const frame = /* @__PURE__ */ cn(buttonTextFieldClasses, "px-control-x");
const outlineFaceClasses =
  "cursor-pointer border-hair bg-background text-foreground shadow-frame " +
  blockMotion + " hover:bg-accent hover:text-accent-foreground focus-visible:focus-ring";

const compactFrame = buttonCompactFrameClasses;

export const buttonSquareFieldClasses = /* @__PURE__ */ cn(
  buttonLayoutClasses,
  buttonInlineFaceClasses,
  "rounded-md",
  buttonTextLayoutClasses,
  outlineFaceClasses,
);


export const buttonVariants = {
  primary: /* @__PURE__ */ cn(
    frame,
    "cursor-pointer border-control bg-primary text-primary-foreground shadow-frame",
    blockMotion,
    "hover:bg-primary-hover focus-visible:focus-ring",
  ),
  outline: /* @__PURE__ */ cn(frame, outlineFaceClasses),
  text: /* @__PURE__ */ cn(frame, buttonTextFaceClasses),
  destructiveText: /* @__PURE__ */ cn(frame, buttonDangerTextFaceClasses),
  destructive: /* @__PURE__ */ cn(
    frame,
    "cursor-pointer border-hair bg-destructive text-destructive-foreground shadow-frame",
    blockMotion,
    "hover:bg-destructive-hover focus-visible:focus-ring-destructive",
  ),
  disabled: /* @__PURE__ */ cn(
    frame,
    "border-control bg-disabled text-disabled-foreground shadow-frame-disabled cursor-not-allowed",
  ),
  disabledText: /* @__PURE__ */ cn(frame, buttonDisabledTextFaceClasses),
};

export type ButtonVariant = keyof typeof buttonVariants;

function pickVariant(props: Record<string, unknown>): ButtonVariant {
  if (props["disabled"] === true || props["aria-disabled"] === true || props["aria-disabled"] === "true") {
    return props["data-variant"] === "text" ? "disabledText" : "disabled";
  }
  if (props["data-destructive"]) {
    return props["data-variant"] === "text" ? "destructiveText" : "destructive";
  }
  const variant = props["data-variant"];
  return typeof variant === "string" && variant in buttonVariants
    ? (variant as ButtonVariant)
    : "primary";
}

function variantFace(variant: ButtonVariant, compact: boolean): string {
  const classes = buttonVariants[variant];
  if (!compact)
    return classes;
  if (variant === "text")
    return /* @__PURE__ */ cn(buttonCompactFrameClasses, buttonTextFaceClasses);
  if (variant === "destructiveText")
    return /* @__PURE__ */ cn(buttonCompactFrameClasses, buttonDangerTextFaceClasses);
  if (variant === "disabledText")
    return /* @__PURE__ */ cn(buttonCompactFrameClasses, buttonDisabledTextFaceClasses);
  return /* @__PURE__ */ cn(classes, compactFrame);
}

export const buttonCompactVariants: Record<ButtonVariant, string> = {
  primary: variantFace("primary", true),
  outline: variantFace("outline", true),
  text: variantFace("text", true),
  destructiveText: variantFace("destructiveText", true),
  destructive: variantFace("destructive", true),
  disabled: variantFace("disabled", true),
  disabledText: variantFace("disabledText", true),
};

export function Button({ className, icon, status, size = "regular", children, ...props }: ButtonProps & { size?: ButtonSize }) {
  return (
    <ButtonHeadless
      {...props}
      icon={icon}
      status={status}
      className={/* @__PURE__ */ cn(variantFace(pickVariant(props), size === "compact"), children === null || children === undefined ? "pure-icon" : undefined, className)}
    >
      {children}
    </ButtonHeadless>
  );
}

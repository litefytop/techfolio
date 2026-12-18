import { IconArrowLeft } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ArrowLeftIcon({ children, ...rest }: ComponentProps<typeof IconArrowLeft>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconArrowLeft
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconArrowLeft>
  );
}

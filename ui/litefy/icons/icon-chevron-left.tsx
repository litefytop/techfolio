import { IconChevronLeft } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ChevronLeftIcon({ children, ...rest }: ComponentProps<typeof IconChevronLeft>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconChevronLeft
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconChevronLeft>
  );
}

import { IconChevronsLeft } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ChevronsLeftIcon({ children, ...rest }: ComponentProps<typeof IconChevronsLeft>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconChevronsLeft
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconChevronsLeft>
  );
}

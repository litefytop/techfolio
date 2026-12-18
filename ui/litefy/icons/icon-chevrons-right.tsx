import { IconChevronsRight } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ChevronsRightIcon({ children, ...rest }: ComponentProps<typeof IconChevronsRight>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconChevronsRight
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconChevronsRight>
  );
}

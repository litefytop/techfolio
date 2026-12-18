import { IconChevronRight } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ChevronRightIcon({ children, ...rest }: ComponentProps<typeof IconChevronRight>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconChevronRight
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconChevronRight>
  );
}

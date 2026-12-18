import { IconChevronUp } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ChevronUpIcon({ children, ...rest }: ComponentProps<typeof IconChevronUp>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconChevronUp
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconChevronUp>
  );
}

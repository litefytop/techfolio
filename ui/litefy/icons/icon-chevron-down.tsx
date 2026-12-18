import { IconChevronDown } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ChevronDownIcon({ children, ...rest }: ComponentProps<typeof IconChevronDown>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconChevronDown
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconChevronDown>
  );
}

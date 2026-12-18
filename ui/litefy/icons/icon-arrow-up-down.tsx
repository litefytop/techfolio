import { IconArrowsUpDown } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ArrowUpDownIcon({ children, ...rest }: ComponentProps<typeof IconArrowsUpDown>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconArrowsUpDown
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconArrowsUpDown>
  );
}

import { IconArrowDown } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ArrowDownIcon({ children, ...rest }: ComponentProps<typeof IconArrowDown>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconArrowDown
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconArrowDown>
  );
}

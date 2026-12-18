import { IconArrowUp } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ArrowUpIcon({ children, ...rest }: ComponentProps<typeof IconArrowUp>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconArrowUp
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconArrowUp>
  );
}

import { IconArrowsHorizontal } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function MoveHorizontalIcon({ children, ...rest }: ComponentProps<typeof IconArrowsHorizontal>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconArrowsHorizontal
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconArrowsHorizontal>
  );
}

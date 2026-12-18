import { IconDots } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function MoreHorizontalIcon({ children, ...rest }: ComponentProps<typeof IconDots>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconDots
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconDots>
  );
}

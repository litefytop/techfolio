import { IconCircleX } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CircleXIcon({ children, ...rest }: ComponentProps<typeof IconCircleX>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconCircleX
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconCircleX>
  );
}

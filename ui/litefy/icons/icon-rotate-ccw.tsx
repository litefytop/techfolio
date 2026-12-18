import { IconRotate2 } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function RotateCcwIcon({ children, ...rest }: ComponentProps<typeof IconRotate2>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconRotate2
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconRotate2>
  );
}

import { IconCopy } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CopyIcon({ children, ...rest }: ComponentProps<typeof IconCopy>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconCopy
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconCopy>
  );
}

import { IconX } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function XIcon({ children, ...rest }: ComponentProps<typeof IconX>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconX
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconX>
  );
}

import { IconCheck } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CheckIcon({ children, ...rest }: ComponentProps<typeof IconCheck>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconCheck
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconCheck>
  );
}

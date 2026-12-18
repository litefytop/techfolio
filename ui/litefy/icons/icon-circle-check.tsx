import { IconCircleCheck } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CircleCheckIcon({ children, ...rest }: ComponentProps<typeof IconCircleCheck>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconCircleCheck
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconCircleCheck>
  );
}

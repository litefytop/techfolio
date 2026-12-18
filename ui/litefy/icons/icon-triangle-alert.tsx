import { IconAlertTriangle } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function TriangleAlertIcon({ children, ...rest }: ComponentProps<typeof IconAlertTriangle>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconAlertTriangle
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconAlertTriangle>
  );
}

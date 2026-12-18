import { IconAlertCircle } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CircleAlertIcon({ children, ...rest }: ComponentProps<typeof IconAlertCircle>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconAlertCircle
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconAlertCircle>
  );
}

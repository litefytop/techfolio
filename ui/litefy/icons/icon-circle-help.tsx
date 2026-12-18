import { IconHelp } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CircleHelpIcon({ children, ...rest }: ComponentProps<typeof IconHelp>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconHelp
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconHelp>
  );
}

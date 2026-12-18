import { IconInfoCircle } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CircleInfoIcon({ children, ...rest }: ComponentProps<typeof IconInfoCircle>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconInfoCircle
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconInfoCircle>
  );
}

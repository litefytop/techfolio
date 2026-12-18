import { IconLoader2 } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function Loader2Icon({ children, ...rest }: ComponentProps<typeof IconLoader2>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconLoader2
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconLoader2>
  );
}

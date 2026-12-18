import { IconEyeOff } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function EyeOffIcon({ children, ...rest }: ComponentProps<typeof IconEyeOff>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconEyeOff
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconEyeOff>
  );
}

import { IconMinus } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function MinusIcon({ children, ...rest }: ComponentProps<typeof IconMinus>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconMinus
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconMinus>
  );
}

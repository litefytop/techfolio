import { IconArrowRight } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ArrowRightIcon({ children, ...rest }: ComponentProps<typeof IconArrowRight>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconArrowRight
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconArrowRight>
  );
}

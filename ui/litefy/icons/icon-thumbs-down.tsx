import { IconThumbDown } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ThumbsDownIcon({ children, ...rest }: ComponentProps<typeof IconThumbDown>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconThumbDown
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconThumbDown>
  );
}

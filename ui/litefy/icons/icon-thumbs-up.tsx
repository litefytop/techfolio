import { IconThumbUp } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ThumbsUpIcon({ children, ...rest }: ComponentProps<typeof IconThumbUp>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconThumbUp
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconThumbUp>
  );
}

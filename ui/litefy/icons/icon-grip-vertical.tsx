import { IconGripVertical } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function GripVerticalIcon({ children, ...rest }: ComponentProps<typeof IconGripVertical>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconGripVertical
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconGripVertical>
  );
}

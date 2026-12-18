import { IconPlus } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function PlusIcon({ children, ...rest }: ComponentProps<typeof IconPlus>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconPlus
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconPlus>
  );
}

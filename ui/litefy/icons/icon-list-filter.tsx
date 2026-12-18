import { IconListDetails } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function ListFilterIcon({ children, ...rest }: ComponentProps<typeof IconListDetails>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconListDetails
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconListDetails>
  );
}

import { IconSearch } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function SearchIcon({ children, ...rest }: ComponentProps<typeof IconSearch>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconSearch
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconSearch>
  );
}

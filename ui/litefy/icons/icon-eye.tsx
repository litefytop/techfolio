import { IconEye } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function EyeIcon({ children, ...rest }: ComponentProps<typeof IconEye>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconEye
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconEye>
  );
}

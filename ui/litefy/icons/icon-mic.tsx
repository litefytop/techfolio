import { IconMicrophone } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function MicIcon({ children, ...rest }: ComponentProps<typeof IconMicrophone>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconMicrophone
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconMicrophone>
  );
}

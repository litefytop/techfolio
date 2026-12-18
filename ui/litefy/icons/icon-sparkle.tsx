import { IconSparkles } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function SparkleIcon({ children, ...rest }: ComponentProps<typeof IconSparkles>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconSparkles
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconSparkles>
  );
}

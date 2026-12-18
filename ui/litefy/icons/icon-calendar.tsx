import { IconCalendar } from "@tabler/icons-react";
import type { ComponentProps } from "react";

export function CalendarIcon({ children, ...rest }: ComponentProps<typeof IconCalendar>) {
  const a11y = "aria-label" in rest || "aria-labelledby" in rest;
  return (
    <IconCalendar
      size={16}
      aria-hidden={!children && !a11y ? "true" : undefined}
      {...rest}
    >
      {children}
    </IconCalendar>
  );
}

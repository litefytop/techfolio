"use client";
import React from "react";
import { warnUnstyled } from "../utils/unstyled-warning";

export type ButtonStatus = {
    icon: React.ReactNode;
    active: boolean;
};

export interface ButtonProps extends Omit<React.ComponentProps<"button">, "className"> {
    className?: string;
    "data-pure-icon"?: true;
    icon?: React.ReactNode;
    status?: ButtonStatus;
}

export function Button({ className, children, style, icon, status, "data-pure-icon": pureIcon, ...props }: ButtonProps) {
    warnUnstyled("Button", className);
    const pure = pureIcon ?? (children === null || children === undefined || undefined);
    const statusIcon = status?.active ? status.icon : undefined;
    const leading = statusIcon ?? icon;
    const reserveIcon = !pure && statusIcon === undefined && icon === undefined;
    return (
        <button
            {...props}
            data-pure-icon={pure}
            data-icon-reserve={reserveIcon ? "" : undefined}
            data-status={status ? "" : undefined}
            className={["data-[status]:inline-grid data-[status]:auto-cols-auto data-[status]:grid-flow-col", className].filter(Boolean).join(" ")}
            style={style}
        >
            {leading}
            {children}
        </button>
    );
}
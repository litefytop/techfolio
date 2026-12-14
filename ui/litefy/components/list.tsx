"use client";
import * as React from "react";

const LAYOUT_BREAKPOINT = 640;

export type ListAccessor<T> = (row: T) => React.ReactNode;

export interface ListField<T> {
    key: keyof T & string;
    header?: React.ReactNode;
    render?: (row: T) => React.ReactNode;
    primary?: boolean;
    className?: string;
}
export interface ListClassNames {
    item?: string;
    media?: string;
    content?: string;
    meta?: string;
    heading?: string;
    description?: string;
    body?: string;
    field?: string;
    fieldLabel?: string;
    fieldValue?: string;
    footer?: string;
    time?: string;
    empty?: string;
}
export interface ListProps<T> extends Omit<React.ComponentProps<"ul">, "className" | "ref"> {
    data: T[];
    fields: ListField<T>[];
    rowKey?: (row: T) => string;
    orientation?: "horizontal" | "vertical" | "auto";
    card?: boolean;
    media?: ListAccessor<T>;
    meta?: ListAccessor<T>;
    heading?: ListAccessor<T>;
    description?: ListAccessor<T>;
    footer?: ListAccessor<T>;
    time?: ListAccessor<T>;
    empty?: React.ReactNode;
    loading?: boolean;
    className?: string;
    classNames?: ListClassNames;
    styles?: {
        root?: React.CSSProperties;
        item?: React.CSSProperties;
    };
}
export function List<T extends object>({ data, fields, rowKey, orientation = "horizontal", card = false, media: renderMedia, meta: renderMeta, heading: renderHeading, description: renderDescription, footer: renderFooter, time: renderTime, empty, loading, className, classNames, styles, ...props }: ListProps<T>) {
    const rootRef = React.useRef<HTMLUListElement>(null);
    const [measuredLayout, setMeasuredLayout] = React.useState<"card" | "row">("card");
    React.useEffect(() => {
        const el = rootRef.current;
        if (!el)
            return;
        const measure = () => setMeasuredLayout(el.clientWidth >= LAYOUT_BREAKPOINT ? "row" : "card");
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    const layout = orientation === "horizontal" ? "row" : orientation === "vertical" ? "card" : measuredLayout;
    const resolvedSurface = card ? "card" : "group";
    const primaryField = fields.find((field) => field.primary) ?? fields[0];
    const restFields = fields.filter((field) => field !== primaryField);
    const valueOf = (field: ListField<T>, row: T) => field.render ? field.render(row) : String(row[field.key] ?? "");
    const hasSlot = (node: React.ReactNode) => node !== null && node !== undefined;
    return (<ul {...props} ref={rootRef} data-layout={layout} data-surface={resolvedSurface} className={className} style={styles?.root}>
      {data.length === 0 ? (<li data-layout={layout} data-surface={resolvedSurface} className={classNames?.empty}>{empty ?? (loading ? "Loading..." : "No data")}</li>) : (data.map((row, i) => {
        const key = rowKey ? rowKey(row) : String(i);
        const media = renderMedia?.(row);
        const meta = renderMeta?.(row);
        const headingValue = renderHeading?.(row);
        const heading = hasSlot(headingValue) ? headingValue : primaryField ? valueOf(primaryField, row) : null;
        const description = renderDescription?.(row);
        const footer = renderFooter?.(row);
        const time = renderTime?.(row);
        const compact = layout === "row" && restFields.length > 0 && !hasSlot(media) && !hasSlot(meta) && !hasSlot(description) && !hasSlot(footer) && !hasSlot(time);
        return (<li key={key} data-layout={layout} data-surface={resolvedSurface} data-compact={compact ? "true" : "false"} className={classNames?.item} style={styles?.item}>
              {hasSlot(media) && (<div data-layout={layout} data-surface={resolvedSurface} className={classNames?.media}>{media}</div>)}
              <div data-layout={layout} data-surface={resolvedSurface} data-compact={compact ? "true" : "false"} className={classNames?.content}>
                  {hasSlot(meta) && (<div data-layout={layout} data-surface={resolvedSurface} className={classNames?.meta}>{meta}</div>)}
                  {hasSlot(heading) && (<span className={classNames?.heading}>{heading}</span>)}
                  {hasSlot(description) && (<p data-layout={layout} data-surface={resolvedSurface} className={classNames?.description}>{description}</p>)}
                  {restFields.length > 0 && (<div data-layout={layout} data-surface={resolvedSurface} data-compact={compact ? "true" : "false"} className={classNames?.body}>
                      {restFields.map((field) => (<div key={field.key} data-layout={layout} data-surface={resolvedSurface} data-compact={compact ? "true" : "false"} className={[field.className, classNames?.field].filter(Boolean).join(" ")}>
                          <span className={classNames?.fieldLabel}>{field.header ?? field.key}</span>
                          <span className={classNames?.fieldValue}>{valueOf(field, row)}</span>
                        </div>))}
                    </div>)}
                  {hasSlot(footer) && (<div data-layout={layout} data-surface={resolvedSurface} className={classNames?.footer}>{footer}</div>)}
                  {hasSlot(time) && (<span data-layout={layout} data-surface={resolvedSurface} className={classNames?.time}>{time}</span>)}
                </div>
            </li>);
    }))}
    </ul>);
}

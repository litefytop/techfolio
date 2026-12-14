import { List as ListHeadless } from "../components/list";
import type { ListProps } from "../components/list";
import { cn, mergeSlots } from "../utils/cn";

const rootClass = [
  /* @__PURE__ */ cn(
    "w-full min-w-0 flex flex-col",
    "data-[layout=card]:gap-5 data-[layout=row]:gap-0",
  ),
  /* @__PURE__ */ cn(
    "data-[surface=group]:gap-0 data-[surface=group]:rounded-lg data-[surface=group]:bg-background data-[surface=group]:text-foreground",
    "data-[surface=group]:border-frame data-[surface=group]:border-border data-[surface=group]:shadow-block data-[surface=group]:p-4",
  ),
].join(" ");

const itemClasses = [
  /* @__PURE__ */ cn(
    "min-w-0 flex",
    "data-[layout=row]:flex-row data-[layout=row]:flex-wrap data-[layout=row]:items-start data-[layout=row]:gap-x-3 data-[layout=row]:gap-y-1",
    "data-[layout=card]:flex-col data-[layout=card]:gap-3",
  ),
  /* @__PURE__ */ cn(
    "data-[surface=card]:rounded-lg data-[surface=card]:bg-card data-[surface=card]:text-card-foreground",
    "data-[surface=card]:border-frame data-[surface=card]:border-border data-[surface=card]:shadow-block data-[surface=card]:p-4",
  ),
  /* @__PURE__ */ cn(
    "data-[surface=group]:px-4 data-[surface=group]:py-3 data-[surface=group]:border-border",
    "data-[surface=group]:not-last:border-b-hair",
  ),
].join(" ");

const mediaClasses = /* @__PURE__ */ cn(
  "shrink-0 overflow-hidden [&_img]:h-full [&_img]:w-full [&_img]:object-cover",
  "data-[layout=row]:size-16 data-[layout=row]:rounded-md",
  "data-[layout=card]:h-24 data-[layout=card]:w-full data-[layout=card]:rounded-sm",
);

const contentClasses = /* @__PURE__ */ cn(
  "min-w-0 flex-1 flex flex-col",
  "data-[compact=true]:flex-row data-[compact=true]:flex-wrap data-[compact=true]:items-baseline data-[compact=true]:justify-between data-[compact=true]:gap-x-3",
);

const metaClasses = "text-xs leading-4";

const headingClasses = "block min-w-0 text-sm leading-5 control-label";

const descriptionClasses = "text-sm leading-5";

const bodyClasses = /* @__PURE__ */ cn(
  "flex flex-col",
  "data-[layout=row]:flex-row data-[layout=row]:flex-wrap data-[layout=row]:items-baseline data-[layout=row]:justify-end data-[layout=row]:gap-x-3",
);

const fieldClasses = /* @__PURE__ */ cn(
  "flex items-baseline gap-x-3 py-1",
  "data-[layout=card]:justify-between data-[layout=card]:not-last:border-b-hair",
  "data-[layout=row]:gap-x-1 data-[compact=true]:gap-x-3",
);

const fieldLabelClasses = "shrink-0 text-xs leading-4";

const fieldValueClasses = "min-w-0 break-words text-right text-sm leading-5";

const footerClasses = "text-xs leading-4";

const timeClasses = "self-end text-right text-xs leading-4";

const emptyClasses = "py-6 text-center text-foreground";

export const listPartClasses = {
  item: itemClasses,
  media: mediaClasses,
  content: contentClasses,
  meta: metaClasses,
  heading: headingClasses,
  description: descriptionClasses,
  body: bodyClasses,
  field: fieldClasses,
  fieldLabel: fieldLabelClasses,
  fieldValue: fieldValueClasses,
  footer: footerClasses,
  time: timeClasses,
  empty: emptyClasses,
};

export function List<T extends object>({ className, classNames, ...props }: ListProps<T>) {
  return (
    <ListHeadless
      {...props}
      className={[rootClass, className].filter(Boolean).join(" ")}
      classNames={mergeSlots(listPartClasses, classNames)}
    />
  );
}

# Appearance contract

Who applies what appearance when a page is built with Litefy. The rules live in `usage.md` (Appearance contract); the concrete values live in the installed `styles/design.md`.

## Who owns what

- Skeleton (`@/ui/litefy/components`): structure, state, keyboard and accessibility only. It carries no appearance; app code never imports it.
- Scheme (`styles/index.css`, `styles/design.md`): tokens — colors, type tiers, spacing, radii, elevation, motion, hit areas.
- Skin (`@/ui/litefy/skins`): the active scheme's look on every component — base appearance, variants, hover, focus, disabled.
- Page code: the scene decisions a skin cannot know — container choice, order, spacing between blocks, width lane, density context, variant and label placement. A page that only stacks skinned controls with none of these is unfinished.

## Do

Import finished components from `@/ui/litefy/skins`; add only layout classes on top:

```tsx
import { Button, Input } from "@/ui/litefy/skins";

export function SearchForm() {
  return (
    <form className="flex flex-wrap items-end gap-2">
      <Input label="Patient" labelPlacement="top" placeholder="Name or ID" />
      <Button type="submit">Search</Button>
      <Button data-variant="text">Reset</Button>
    </form>
  );
}
```

When no installed component fits the job — it does not fit the container, lacks the behavior, or a local component is clearly better — write a local component instead. That is allowed, not a violation; it still follows this contract (scheme semantic tokens only, accessibility floor, no hard-coded color values).

Choose appearance through props and documented attributes (`data-variant`, `labelPlacement`), and density through the container (`density-compact`), never through one control's size:

```tsx
<div className="density-compact flex flex-wrap items-end gap-2">
  <Input label="Patient" labelPlacement="top" />
</div>
```

Inside a compact container, a block that should return to the standard tier declares `density-regular` on its own wrapper:

```tsx
<div className="density-compact flex flex-col gap-2">
  <Input label="Patient" labelPlacement="top" />
  <div className="density-regular">
    <Input label="Note" labelPlacement="top" />
  </div>
</div>
```

## Don't

- Don't re-skin a component with your own background, text color, border, radius or shadow classes:

```tsx
<Button className="rounded-full bg-violet-600 text-white shadow-lg">Save</Button>
```

- Don't render a skeleton from `@/ui/litefy/components` or the bare `@/ui/litefy` barrel, and don't assume a component without classes gets styled later — nothing will add the skin. Fix the import path to `@/ui/litefy/skins`.
- Don't add a second label, helper text or error line beside a field control; pass `label` / `description` / `error` to the control.
- Don't shrink one control with `h-*` or `size-*`; add `density-compact` to the container and let the children follow.
- Don't leave a page as skinned controls stacked with no container, spacing or width-lane decision.
const warned = /* @__PURE__ */ new Set<string>();

export function warnUnstyled(name: string, className?: string): void {
    if (process.env.NODE_ENV === "production") return;
    if (className !== undefined && className.trim() !== "") return;
    if (warned.has(name)) return;
    warned.add(name);
    console.warn(
        `[litefy] <${name}> rendered without a skin class: skeletons under components/ carry no appearance. Import the skinned component from "@/ui/litefy/skins" or pass the skin classes.`,
    );
}

export function resetUnstyledWarnings(): void {
    warned.clear();
}
"use client";

import { cn } from "@/lib/utils";

/** iOS segmented control, used as tabs. Arrow keys move between segments. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length];
    if (next) onChange(next.value);
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="grid h-11 shrink-0 gap-0.5 rounded-[12px] bg-raised p-[3px]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn("rounded-[9px] text-subhead transition-colors", selected ? "bg-line font-semibold text-fg" : "font-medium text-muted")}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

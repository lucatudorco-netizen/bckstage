"use client";
import { cn } from "@/lib/utils";

/** iOS-style segmented control: one choice out of a few, always visible. */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid h-11 gap-0.5 rounded-button bg-card p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-[10px] text-footnote transition-colors duration-150",
              selected ? "bg-raised font-semibold text-fg" : "font-medium text-dim active:text-muted",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

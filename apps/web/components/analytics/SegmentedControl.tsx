"use client";
import { cn } from "@/lib/utils";

/** iOS segmented control: one choice out of two or three short options. */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid h-11 gap-1 rounded-button bg-raised p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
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
              "rounded-[10px] text-subhead transition-colors duration-150",
              selected ? "bg-line font-semibold text-fg" : "font-medium text-muted active:text-fg",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

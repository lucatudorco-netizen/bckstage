"use client";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Big selectable row for one-answer questions (role="radio" inside a radiogroup). */
export function OptionRow({ label, hint, selected, onSelect }: { label: string; hint?: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]",
        selected ? "border-fg bg-raised" : "border-card bg-card",
      )}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-body font-medium">{label}</span>
        {hint ? <span className="text-footnote text-dim">{hint}</span> : null}
      </span>
      {selected ? (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-fg">
          <Check className="size-3.5 text-bg" strokeWidth={3} aria-hidden="true" />
        </span>
      ) : (
        <span aria-hidden="true" className="mx-0.5 size-5 shrink-0 rounded-full border-2 border-line" />
      )}
    </button>
  );
}

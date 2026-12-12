"use client";
import { cn } from "@/lib/utils";

/** A settings row that is one big switch: title, optional detail, iOS-style toggle on the right. */
export function SwitchRow({ title, detail, checked, onChange, disabled }: { title: string; detail?: string; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-raised disabled:opacity-40"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body">{title}</span>
        {detail ? <span className="text-footnote text-dim">{detail}</span> : null}
      </span>
      <span
        aria-hidden="true"
        className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200", checked ? "bg-fg" : "bg-line")}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-[27px] rounded-full transition-transform duration-200 ease-out",
            checked ? "translate-x-5 bg-bg" : "translate-x-0 bg-fg",
          )}
        />
      </span>
    </button>
  );
}

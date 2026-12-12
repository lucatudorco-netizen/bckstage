"use client";
import { cn } from "@/lib/utils";

/** Step heading in the wizard: "Step 2 of 4" + the question. */
export function StepHeading({ step, of, title, hint }: { step: number; of: number; title: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-subhead text-dim tabular-nums">
        Step {step} of {of}
      </p>
      <h1 className="text-title1 font-bold tracking-title text-balance">{title}</h1>
      {hint ? <p className="text-body font-medium text-muted text-pretty">{hint}</p> : null}
    </div>
  );
}

/** Inset grouped form section: rows separated by hairlines. */
export function FieldGroup({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">{children}</div>
      {footer ? <div className="px-4 text-footnote text-dim">{footer}</div> : null}
    </div>
  );
}

/** A labelled native date row. The whole row is tappable; iOS opens its wheel picker. */
export function DateRow({ label, value, min, onChange, invalid }: { label: string; value: string; min?: string; onChange: (v: string) => void; invalid?: boolean }) {
  return (
    <label className="flex min-h-[52px] items-center justify-between gap-3 px-4">
      <span className="text-body">{label}</span>
      <input
        type="date"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cn(
          "min-h-11 appearance-none bg-transparent text-right text-body tabular-nums outline-none [&::-webkit-date-and-time-value]:text-right",
          value ? "text-fg" : "text-dim",
          invalid && "text-bad",
        )}
      />
    </label>
  );
}

/** A labelled single-line text row. */
export function TextRow({ label, value, placeholder, onChange, maxLength = 80 }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void; maxLength?: number }) {
  return (
    <label className="flex min-h-[52px] items-center justify-between gap-3 px-4">
      <span className="shrink-0 text-body">{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-right text-body outline-none placeholder:text-dim"
      />
    </label>
  );
}

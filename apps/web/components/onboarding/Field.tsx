"use client";
import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** iOS inset grouped form: fields share one card, separated by hairlines. */
export function FieldGroup({ children, className, footer }: { children: React.ReactNode; className?: string; footer?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">{children}</div>
      {footer ? <div className="px-4 text-footnote text-dim">{footer}</div> : null}
    </div>
  );
}

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label: string;
  /** Text shown inside the field before the value, e.g. "@". */
  prefix?: string;
};

/** One row of a FieldGroup. The label stays visible above the value (no placeholder-only labels). */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, prefix, className, type, id, ...rest }, ref) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const inputId = id ?? `field-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className={cn("flex min-h-[60px] items-center gap-2 px-4", className)}>
      <label htmlFor={inputId} className="flex min-w-0 flex-1 flex-col justify-center py-2">
        <span className="text-footnote text-dim">{label}</span>
        <span className="flex items-baseline">
          {prefix ? <span aria-hidden="true" className="text-body text-dim">{prefix}</span> : null}
          <input
            ref={ref}
            id={inputId}
            type={isPassword && revealed ? "text" : type}
            className="h-7 w-full min-w-0 bg-transparent text-body text-fg outline-none placeholder:text-dim/70"
            {...rest}
          />
        </span>
      </label>
      {isPassword ? (
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          aria-label={revealed ? "Hide password" : "Show password"}
          aria-pressed={revealed}
          className="-mr-2.5 flex size-11 shrink-0 items-center justify-center text-dim active:text-fg"
        >
          {revealed ? <EyeOff className="size-5" strokeWidth={1.8} /> : <Eye className="size-5" strokeWidth={1.8} />}
        </button>
      ) : null}
    </div>
  );
});

/** Inline message under a form: what went wrong and what to do. */
export function FormMessage({ children, tone = "bad" }: { children: React.ReactNode; tone?: "bad" | "muted" }) {
  return (
    <p role={tone === "bad" ? "alert" : undefined} className={cn("px-4 text-footnote", tone === "bad" ? "text-bad" : "text-muted")}>
      {children}
    </p>
  );
}

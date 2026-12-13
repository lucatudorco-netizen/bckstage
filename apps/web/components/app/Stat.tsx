"use client";
import type { Metric } from "@bckstage/core/contracts";
import { compact, deltaPct, shortSourceLine } from "@/lib/format";
import { useCountUp, useMounted } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function StatTile({ label, metric, missing, className, format = compact }: { label: string; metric?: Metric | null; missing?: string | null; className?: string; format?: (n: number) => string }) {
  const d = metric ? deltaPct(metric.delta7d) : null;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-card bg-card p-4 lg:p-5", className)}>
      <span className="truncate text-footnote text-dim">{label}</span>
      {metric ? (
        <>
          <CountUp value={metric.value} format={format} className="text-large-title font-bold leading-[1.05] tracking-title tabular-nums" />
          {d ? <span className={cn("text-footnote tabular-nums", (metric.delta7d ?? 0) >= 0 ? "text-ok" : "text-bad")}>{d} săptămâna asta</span> : null}
          <span className="mt-auto text-caption text-dim">{shortSourceLine(metric)}</span>
        </>
      ) : (
        <span className="text-subhead text-muted">{missing ?? "Încă nu avem cifra asta"}</span>
      )}
    </div>
  );
}

/** A figure that counts up to its value; screen readers get the final value straight away. */
export function CountUp({ value, format = compact, className }: { value: number; format?: (n: number) => string; className?: string }) {
  const shown = useCountUp(value);
  return (
    <span className={className}>
      <span aria-hidden="true">{format(Math.abs(shown - value) < 1e-9 ? value : shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

export function ProgressBar({ value, label, className }: { value: number; label?: string; className?: string }) {
  const mounted = useMounted();
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-1 overflow-hidden rounded-full bg-line", className)}>
      <div className="h-full w-full origin-left rounded-full bg-fg transition-transform duration-1000 ease-[var(--ease-out)]" style={{ transform: `scaleX(${mounted ? v / 100 : 0})` }} />
    </div>
  );
}

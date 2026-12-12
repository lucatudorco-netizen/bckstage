import type { Metric } from "@bckstage/core/contracts";
import { compact, deltaPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A number tile: label, big value, weekly change. Missing data says so instead of inventing. */
export function StatTile({ label, metric, missing, className, format = compact }: { label: string; metric?: Metric | null; missing?: string | null; className?: string; format?: (n: number) => string }) {
  const d = metric ? deltaPct(metric.delta7d) : null;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5 rounded-card bg-card p-4", className)}>
      <span className="truncate text-footnote text-dim">{label}</span>
      {metric ? (
        <>
          <span className="text-large-title font-bold leading-[1.05] tracking-title tabular-nums">{format(metric.value)}</span>
          {d ? <span className={cn("text-footnote tabular-nums", (metric.delta7d ?? 0) >= 0 ? "text-ok" : "text-bad")}>{d} săptămâna asta</span> : <span className="text-footnote text-dim">Încă nu vedem schimbări</span>}
        </>
      ) : (
        <span className="text-subhead text-muted">{missing ?? "Încă nu avem cifra asta"}</span>
      )}
    </div>
  );
}

/** Thin progress bar (goal, uploads). */
export function ProgressBar({ value, label, className }: { value: number; label?: string; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={cn("h-1 overflow-hidden rounded-full bg-line", className)}>
      <div className="h-full rounded-full bg-fg transition-[width] duration-500" style={{ width: `${v}%` }} />
    </div>
  );
}

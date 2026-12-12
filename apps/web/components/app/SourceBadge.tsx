import type { Metric } from "@bckstage/core/contracts";
import { sourceLine } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Simulated, updated today at 06:00". Non-negotiable: every number shows its source and date. */
export function SourceBadge({ source, capturedAt, className }: Pick<Metric, "source" | "capturedAt"> & { className?: string }) {
  return <p className={cn("text-caption text-dim", className)}>{sourceLine({ source, capturedAt })}</p>;
}

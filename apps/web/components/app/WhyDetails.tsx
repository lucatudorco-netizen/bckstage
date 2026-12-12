import type { DataRef } from "@bckstage/core/contracts";
import { BarChart3, ChevronDown } from "lucide-react";
import { shortDate, sourceLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * "De ce?" folded by default: the reason and the artist's own numbers behind a
 * recommendation (non-negotiable 3) stay one tap away instead of filling the card.
 */
export function WhyDetails({ why, dataRefs, className }: { why?: string | null; dataRefs: DataRef[]; className?: string }) {
  if (!why && dataRefs.length === 0) return null;
  return (
    <details className={cn("group rounded-inner bg-raised", className)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-footnote font-semibold [&::-webkit-details-marker]:hidden">
        De ce?
        <ChevronDown aria-hidden="true" className="size-4 text-dim transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-2.5 px-3 pb-3">
        {why ? <p className="text-subhead text-muted text-pretty">{why}</p> : null}
        {dataRefs.length > 0 ? (
          <ul aria-label="Pe baza cifrelor tale" className="flex flex-col gap-1.5">
            {dataRefs.map((ref) => (
              <li key={`${ref.type}:${ref.id}`} className="flex items-start gap-2 text-footnote text-fg tabular-nums">
                <BarChart3 aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-dim" />
                <span className="text-pretty">
                  {ref.label}
                  {source(ref) ? <span className="text-dim"> · {source(ref)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </details>
  );
}

function source(ref: DataRef): string | null {
  if (!ref.source) return null;
  if (ref.source === "demo") return "Simulat";
  return ref.capturedAt ? `${sourceLabel(ref.source)} · ${shortDate(ref.capturedAt)}` : sourceLabel(ref.source);
}

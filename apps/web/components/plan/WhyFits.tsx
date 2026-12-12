import type { DataRef, PlannedPost } from "@bckstage/core/contracts";
import { BarChart3, ChevronDown } from "lucide-react";
import { shortDate, sourceLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { namePlatforms } from "./labels";

/** The reason in one line, with the artist's numbers behind it one tap away. */
export function WhyFits({ why, className }: { why: PlannedPost["why"]; className?: string }) {
  if (!why.text && why.dataRefs.length === 0) return null;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <h3 className="text-footnote font-semibold text-dim">De ce ți se potrivește</h3>
      {why.text ? <p className="text-subhead text-muted text-pretty">{namePlatforms(why.text)}</p> : null}
      {why.dataRefs.length ? (
        <details className="group">
          <summary className="-my-1 flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-subhead font-semibold active:opacity-60 [&::-webkit-details-marker]:hidden">
            Vezi cifrele
            <ChevronDown aria-hidden="true" className="size-4 text-dim transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <ul aria-label="Pe baza cifrelor tale" className="flex flex-col gap-2 pt-1">
            {why.dataRefs.map((ref) => (
              <li key={`${ref.type}:${ref.id}`} className="flex items-start gap-2 text-footnote tabular-nums">
                <BarChart3 aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-dim" />
                <span className="text-pretty">
                  {namePlatforms(ref.label)}
                  {refSource(ref) ? <span className="text-dim"> · {refSource(ref)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

export function refSource(ref: DataRef): string | null {
  if (!ref.source) return null;
  if (ref.source === "demo") return "Simulat";
  return ref.capturedAt ? `${sourceLabel(ref.source)} · ${shortDate(ref.capturedAt)}` : sourceLabel(ref.source);
}

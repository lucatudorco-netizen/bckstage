import type { PlannedPost } from "@bckstage/core/contracts";
import { cn } from "@/lib/utils";
import { namePlatforms } from "./labels";

/** "Why this fits you": the reason plus the artist's own data it rests on. */
export function WhyFits({ why, className }: { why: PlannedPost["why"]; className?: string }) {
  if (!why.text && why.dataRefs.length === 0) return null;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <h3 className="text-footnote font-semibold text-dim">Why this fits you</h3>
      {why.text ? <p className="text-subhead text-muted text-pretty">{why.text}</p> : null}
      {why.dataRefs.length ? (
        <ul aria-label="Based on" className="flex flex-wrap gap-1.5">
          {why.dataRefs.map((ref) => (
            <li key={`${ref.type}:${ref.id}`} className="rounded-full border border-line px-2.5 py-1 text-caption font-medium text-muted tabular-nums">
              {namePlatforms(ref.label)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

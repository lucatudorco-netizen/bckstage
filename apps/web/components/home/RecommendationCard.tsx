import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Recommendation } from "@bckstage/core/contracts";

/** Today's advice, always backed by the artist's own numbers (dataRefs). */
export function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <section aria-label="Recomandare" className="flex flex-col gap-3 rounded-card bg-card p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-callout font-semibold tracking-sub text-pretty">{rec.title}</h2>
        <p className="text-subhead text-muted text-pretty">{rec.body}</p>
      </div>
      <div className="flex flex-col gap-2 rounded-inner bg-raised p-3">
        <p className="text-footnote text-muted text-pretty">
          <span className="font-semibold text-fg">De ce ți se potrivește. </span>
          {rec.why}
        </p>
        {rec.dataRefs.length > 0 ? (
          <ul aria-label="Pe baza datelor" className="flex flex-wrap gap-1.5">
            {rec.dataRefs.map((ref) => (
              <li key={`${ref.type}-${ref.id}`} className="rounded-full border border-line px-2.5 py-1 text-caption font-medium text-muted">
                {ref.label}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {rec.action ? (
        <Link href={rec.action.deepLink} className="-my-1 flex min-h-11 items-center gap-1 self-start text-subhead font-semibold">
          {rec.action.label}
          <ChevronRight aria-hidden="true" className="size-4" strokeWidth={2.4} />
        </Link>
      ) : null}
    </section>
  );
}

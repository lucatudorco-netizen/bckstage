import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Recommendation } from "@bckstage/core/contracts";
import { WhyDetails } from "@/components/app";

export function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <section aria-label="Recomandare" className="flex flex-col gap-3 rounded-card bg-card p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-callout font-semibold tracking-sub text-pretty">{rec.title}</h2>
        <p className="text-subhead text-muted text-pretty">{rec.body}</p>
      </div>
      <WhyDetails why={rec.why} dataRefs={rec.dataRefs} />
      {rec.action ? (
        <Link href={rec.action.deepLink} className="-my-1 flex min-h-11 items-center gap-1 self-start text-subhead font-semibold">
          {rec.action.label}
          <ChevronRight aria-hidden="true" className="size-4" strokeWidth={2.4} />
        </Link>
      ) : null}
    </section>
  );
}

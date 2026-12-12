import type { Recommendation } from "@bckstage/core/contracts";
import { ButtonLink, Card, WhyDetails } from "@/components/app";

export function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <Card as="article" className="flex flex-col gap-3 p-5">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-title3 font-semibold tracking-sub text-balance">{rec.title}</h3>
        <p className="text-subhead text-muted text-pretty">{rec.body}</p>
      </div>
      <WhyDetails why={rec.why} dataRefs={rec.dataRefs} />
      {rec.action ? (
        <ButtonLink href={rec.action.deepLink} variant="secondary" size="md" className="self-start">
          {rec.action.label}
        </ButtonLink>
      ) : null}
    </Card>
  );
}

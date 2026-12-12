import type { Recommendation } from "@bckstage/core/contracts";
import { ButtonLink, Card, Pill } from "@/components/app";

/** A recommendation from the assistant: what to do, why it fits, and the data behind it. */
export function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <Card as="article" className="flex flex-col gap-3 p-5">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-title3 font-semibold tracking-sub text-balance">{rec.title}</h3>
        <p className="text-subhead text-muted text-pretty">{rec.body}</p>
      </div>
      <div className="flex flex-col gap-2 rounded-inner bg-raised p-3">
        <p className="text-footnote text-dim">De ce ți se potrivește</p>
        <p className="text-subhead text-pretty">{rec.why}</p>
        {rec.dataRefs.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5 pt-0.5" aria-label="Pe baza">
            {rec.dataRefs.map((ref) => (
              <li key={`${ref.type}:${ref.id}`} className="flex">
                <Pill className="h-auto min-h-6 py-1 bg-line/60">{ref.label}</Pill>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {rec.action ? (
        <ButtonLink href={rec.action.deepLink} variant="secondary" size="md" className="self-start">
          {rec.action.label}
        </ButtonLink>
      ) : null}
    </Card>
  );
}

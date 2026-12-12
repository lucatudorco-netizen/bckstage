import type { OrgSummary } from "@bckstage/core/contracts";
import { ButtonLink, Card, ProgressBar } from "@/components/app";
import { count } from "./ui";

const usedPct = (org: OrgSummary) => (org.seats > 0 ? (org.used / org.seats) * 100 : 0);

/** Compact seat count for the roster header, with the way to invite more. */
export function SeatsStrip({ org }: { org: OrgSummary }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-subhead text-muted">
          <span className="font-semibold text-fg tabular-nums">
            {org.used} din {org.seats}
          </span>{" "}
          locuri ocupate
        </p>
        <ButtonLink href="/label/seats" variant="secondary" size="md" className="-my-1 bg-line">
          Invită artiști
        </ButtonLink>
      </div>
      <ProgressBar value={usedPct(org)} label={`${org.used} din ${org.seats} locuri ocupate`} />
    </Card>
  );
}

/** Large seat summary for the Seats screen. */
export function SeatsSummary({ org }: { org: OrgSummary }) {
  const free = Math.max(0, org.seats - org.used);
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-baseline gap-2">
        <span className="text-large-title font-bold leading-none tracking-title tabular-nums">{org.used}</span>
        <span className="text-subhead text-muted tabular-nums">din {org.seats} locuri ocupate</span>
      </div>
      <ProgressBar value={usedPct(org)} label={`${org.used} din ${org.seats} locuri ocupate`} />
      <p className="text-footnote text-dim">
        {free > 0 ? `${count(free, "loc liber", "locuri libere")}.` : "Toate locurile sunt ocupate. Eliberează unul ca să inviți pe cineva."}
      </p>
    </Card>
  );
}

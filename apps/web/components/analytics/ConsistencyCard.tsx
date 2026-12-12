import type { Consistency } from "@bckstage/core/contracts";
import { Card, Dot } from "@/components/app";

/** Planned vs posted vs missed, as three numbers and one thin bar. */
export function ConsistencyCard({ consistency }: { consistency: Consistency }) {
  const { planned, posted, missed } = consistency;
  const upcoming = Math.max(0, planned - posted - missed);
  const share = (n: number) => `${(n / planned) * 100}%`;
  return (
    <Card className="flex flex-col gap-4 p-5">
      <p className="text-body font-medium text-pretty">
        {posted} of {planned} planned {planned === 1 ? "post is" : "posts are"} up{missed > 0 ? `, ${missed} missed` : ""}.
      </p>
      <div
        role="img"
        aria-label={`${posted} posted, ${missed} missed, ${upcoming} still to come, out of ${planned} planned`}
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
      >
        {posted > 0 ? <span className="h-full rounded-full bg-fg" style={{ width: share(posted) }} /> : null}
        {missed > 0 ? <span className="h-full rounded-full bg-bad" style={{ width: share(missed) }} /> : null}
        {upcoming > 0 ? <span className="h-full rounded-full bg-line" style={{ width: share(upcoming) }} /> : null}
      </div>
      <dl className="grid grid-cols-3 gap-3">
        <Figure label="Posted" value={posted} dot={<span aria-hidden="true" className="inline-block size-2 rounded-full bg-fg" />} />
        <Figure label="Missed" value={missed} dot={<Dot tone="bad" />} />
        <Figure label="To come" value={upcoming} dot={<span aria-hidden="true" className="inline-block size-2 rounded-full bg-line" />} />
      </dl>
      <p className="text-caption text-dim">From your Backstage calendar</p>
    </Card>
  );
}

function Figure({ label, value, dot }: { label: string; value: number; dot: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="flex items-center gap-1.5 text-footnote text-dim">{dot}{label}</dt>
      <dd className="text-title2 font-bold tracking-title tabular-nums">{value}</dd>
    </div>
  );
}

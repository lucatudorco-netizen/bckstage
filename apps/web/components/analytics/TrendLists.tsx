import type { Analytics, Trend } from "@bckstage/core/contracts";
import { ArrowUpRight } from "lucide-react";
import { Card, ListGroup, ListRow, SourceBadge } from "@/components/app";
import { deltaPct, PLATFORM_LABEL, sourceLine } from "@/lib/format";
import { sharedSource } from "./sharedSource";

const KIND_LABEL: Record<Trend["kind"], string> = {
  breakout_artist: "Artist",
  sound: "Sound",
  hashtag: "Hashtag",
};

const where = (t: Trend) =>
  `${KIND_LABEL[t.kind]} on ${PLATFORM_LABEL[t.platform] ?? t.platform}`;

function Growth({ value }: { value: number | null }) {
  const text = deltaPct(value);
  return text ? (
    <span className="tabular-nums text-fg">{text}</span>
  ) : (
    <span className="text-footnote">Growth unknown</span>
  );
}

/** Artists and sounds taking off in the artist's scene. */
export function BreakoutsList({ items }: { items: Trend[] }) {
  return (
    <ListGroup
      footer={`${sourceLine(items[0])}. Growth between daily snapshots.`}
    >
      {items.map((t) => (
        <ListRow
          key={t.id}
          title={t.name}
          subtitle={where(t)}
          trailing={
            <>
              <Growth value={t.growth} />
              {t.url ? (
                <ArrowUpRight
                  className="size-4 text-dim"
                  aria-label="Opens in a new tab"
                />
              ) : null}
            </>
          }
          {...(t.url
            ? { onClick: () => window.open(t.url!, "_blank", "noreferrer") }
            : {})}
        />
      ))}
    </ListGroup>
  );
}

/** Trends that pass the artist's persona filter, each with its reason. */
export function TrendsList({ items }: { items: Analytics["trends"] }) {
  const shared = sharedSource(items.map((i) => i.trend));
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-3">
        {items.map(({ trend, fitsBecause }) => (
          <Card as="li" key={trend.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <h3 className="truncate text-body font-semibold">
                  {trend.name}
                </h3>
                <span className="text-footnote text-dim">{where(trend)}</span>
              </div>
              <span className="shrink-0 text-body">
                <Growth value={trend.growth} />
              </span>
            </div>
            <p className="text-subhead text-muted text-pretty">
              <span className="font-semibold text-fg">Fits because </span>
              {lowerFirst(fitsBecause)}
            </p>
            <div className="flex items-center justify-between gap-3 empty:hidden">
              {shared ? null : (
                <SourceBadge
                  source={trend.source}
                  capturedAt={trend.capturedAt}
                />
              )}
              {trend.url ? (
                <a
                  href={trend.url}
                  target="_blank"
                  rel="noreferrer"
                  className="-my-2 ml-auto inline-flex min-h-11 shrink-0 items-center gap-0.5 text-footnote font-medium"
                >
                  Open
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  <span className="sr-only"> {trend.name}</span>
                </a>
              ) : null}
            </div>
          </Card>
        ))}
      </ul>
      {shared ? (
        <div className="px-4">
          <SourceBadge {...shared} />
        </div>
      ) : null}
    </div>
  );
}

/** "Growing in Folk" → "growing in Folk", so it reads on from "Fits because". Leaves acronyms alone. */
function lowerFirst(s: string) {
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

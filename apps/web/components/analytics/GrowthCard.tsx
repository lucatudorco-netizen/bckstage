"use client";
import { useMemo, useState } from "react";
import type { Series } from "@bckstage/core/contracts";
import { Card, Chip, ChipRow, SourceBadge } from "@/components/app";
import { full, PLATFORM_LABEL, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LineChart, type ChartPoint } from "./LineChart";
import { SegmentedControl } from "./SegmentedControl";

type Range = "7" | "30";
const RANGES = [
  { value: "7", label: "7 zile" },
  { value: "30", label: "30 de zile" },
] as const;

const seriesKey = (s: Pick<Series, "platform" | "metric">) => `${s.platform}:${s.metric}`;

/** Growth per platform over 7 or 30 days, with the headline number and its change. */
export function GrowthCard({ series, preferredKey }: { series: Series[]; preferredKey?: string | null }) {
  const [range, setRange] = useState<Range>("7");
  const [key, setKey] = useState(() => (preferredKey && series.some((s) => seriesKey(s) === preferredKey) ? preferredKey : seriesKey(series[0])));
  const [active, setActive] = useState<number | null>(null);

  const current = series.find((s) => seriesKey(s) === key) ?? series[0];
  const view = useMemo(() => sliceRange(current.points, Number(range)), [current, range]);
  const duplicatePlatform = (s: Series) => series.filter((x) => x.platform === s.platform).length > 1;

  const scrubbed = active !== null ? view.points[active] : null;
  const latest = view.points[view.points.length - 1];

  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl label="Perioadă" value={range} options={RANGES} onChange={(r) => { setRange(r); setActive(null); }} />
      {series.length > 1 ? (
        <ChipRow>
          {series.map((s) => (
            <Chip key={seriesKey(s)} selected={seriesKey(s) === key} onClick={() => { setKey(seriesKey(s)); setActive(null); }}>
              {duplicatePlatform(s) ? s.label : (PLATFORM_LABEL[s.platform] ?? s.platform)}
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      <Card className="flex flex-col gap-4 p-5">
        {latest ? (
          <>
            <div className="flex flex-col gap-1" aria-live="polite">
              <span className="text-footnote text-dim">{scrubbed ? shortDate(scrubbed.date) : current.label}</span>
              <span className="text-large-title font-bold leading-[1.05] tracking-title tabular-nums">{full((scrubbed ?? latest).value)}</span>
              <ChangeLine view={view} range={range} active={active} />
            </div>
            {view.points.length > 1 ? (
              <>
                {view.comparison ? <Legend range={range} /> : null}
                <LineChart
                  points={view.points}
                  comparison={view.comparison ?? undefined}
                  activeIndex={active}
                  onActiveChange={setActive}
                  summary={summarise(current.label, view.points, range)}
                />
              </>
            ) : (
              <p className="text-subhead text-muted">Avem doar o zi de date. Graficul începe mâine.</p>
            )}
            <SourceBadge source={current.source} capturedAt={current.capturedAt} />
          </>
        ) : (
          <p className="text-subhead text-muted">Nu avem încă cifre pentru {current.label}.</p>
        )}
      </Card>
    </div>
  );
}

function ChangeLine({ view, range, active }: { view: RangeView; range: Range; active: number | null }) {
  if (active !== null) {
    const before = view.comparison?.[active];
    return <span className="text-footnote text-dim tabular-nums">{before ? `${full(before.value)} în perioada dinainte` : "Trage ca să vezi fiecare zi"}</span>;
  }
  if (view.change === null) return <span className="text-footnote text-dim">Încă nu avem destul istoric pentru comparație</span>;
  const { abs, pct } = view.change;
  const up = abs >= 0;
  const sign = up ? "+" : "−";
  const pctText = `${sign}${Math.abs(pct * 100).toFixed(Math.abs(pct) >= 0.1 ? 0 : 1)}%`;
  return (
    <span className={cn("text-footnote tabular-nums", up ? "text-ok" : "text-bad")}>
      {sign}{full(Math.abs(abs))} ({pctText}) <span className="text-dim">{view.days === Number(range) ? `în ${range === "30" ? "30 de" : range} zile` : `din ${shortDate(view.since)}`}</span>
    </span>
  );
}

function Legend({ range }: { range: Range }) {
  return (
    <div className="flex gap-4 text-caption text-muted" aria-hidden="true">
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded-full bg-fg" />Ultimele {range === "30" ? "30 de" : range} zile</span>
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded-full bg-dim" />Perioada dinainte</span>
    </div>
  );
}

type RangeView = {
  points: ChartPoint[];
  /** Same-length window just before `points`, when the history covers it. */
  comparison: ChartPoint[] | null;
  change: { abs: number; pct: number } | null;
  /** How many days the change covers (fewer than the range when history is short), and from when. */
  days: number;
  since: string;
};

function sliceRange(all: ChartPoint[], days: number): RangeView {
  const sorted = [...all].sort((a, b) => a.date.localeCompare(b.date));
  const points = sorted.slice(-days);
  const before = sorted.slice(-days * 2, -days);
  const comparison = before.length === points.length && points.length > 1 ? before : null;
  // Change over the range: today vs the day the range starts from (one point before the window when we have it).
  const baseIndex = sorted.length - points.length - 1;
  const base = baseIndex >= 0 ? sorted[baseIndex] : points[0];
  const last = points[points.length - 1];
  const spanDays = base && last ? Math.round((Date.parse(last.date) - Date.parse(base.date)) / 86_400_000) : 0;
  const change = base && last && base !== last && base.value !== 0 ? { abs: last.value - base.value, pct: (last.value - base.value) / base.value } : null;
  return { points, comparison, change, days: spanDays, since: base?.date ?? "" };
}

function summarise(label: string, points: ChartPoint[], range: Range) {
  const first = points[0];
  const last = points[points.length - 1];
  const dir = last.value >= first.value ? "a crescut" : "a scăzut";
  return `${label}, ultimele ${range} zile: ${full(first.value)} pe ${shortDate(first.date)}, ${dir} la ${full(last.value)} pe ${shortDate(last.date)}.`;
}

"use client";
import { useMemo, useState } from "react";
import type { Series } from "@bckstage/core/contracts";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card, SourceBadge } from "@/components/app";
import { compact, full, PLATFORM_LABEL, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LineChart, type ChartPoint } from "./LineChart";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { SegmentedControl } from "./SegmentedControl";
import { addDays } from "@/components/calendar/dates";

type Range = "7" | "30";
const RANGES = [
  { value: "7", label: "7 zile" },
  { value: "30", label: "30 zile" },
] as const;

const seriesKey = (s: Pick<Series, "platform" | "metric">) => `${s.platform}:${s.metric}`;

export function GrowthCard({ series, preferredKey }: { series: Series[]; preferredKey?: string | null }) {
  const [range, setRange] = useState<Range>("7");
  const [key, setKey] = useState(() => (preferredKey && series.some((s) => seriesKey(s) === preferredKey) ? preferredKey : seriesKey(series[0])));
  const [active, setActive] = useState<number | null>(null);

  const current = series.find((s) => seriesKey(s) === key) ?? series[0];
  const view = useMemo(() => sliceRange(current.points, Number(range)), [current, range]);
  const duplicatePlatform = (s: Series) => series.filter((x) => x.platform === s.platform).length > 1;

  const latest = view.points[view.points.length - 1];

  return (
    <Card className="flex flex-col gap-5 p-4">
      {series.length > 1 ? (
        <div role="tablist" aria-label="Platformă" className="flex gap-1 overflow-x-auto rounded-[14px] p-1 shadow-[inset_0_0_0_1px_rgb(242_239_233/0.07)] [scrollbar-width:none]">
          {series.map((s) => {
            const selected = seriesKey(s) === key;
            return (
              <button
                key={seriesKey(s)}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => { setKey(seriesKey(s)); setActive(null); }}
                className={cn(
                  "flex min-h-14 min-w-[68px] flex-1 flex-col items-center justify-center gap-1 rounded-inner px-2 text-caption transition-[background-color,color,box-shadow] duration-300 active:scale-[0.97]",
                  selected ? "bg-raised font-medium text-fg shadow-[inset_0_0_0_1px_rgb(242_239_233/0.1)]" : "font-medium text-dim hover:text-fg",
                )}
              >
                <PlatformIcon platform={s.platform} className="size-5" />
                <span className="whitespace-nowrap">{duplicatePlatform(s) ? shortMetric(s) : (PLATFORM_LABEL[s.platform] ?? s.platform)}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {latest ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-footnote text-muted">{current.label}</span>
              <span className="text-large-title font-bold leading-[1.05] tracking-title tabular-nums">{compactOrFull(latest.value)}</span>
              <ChangeLine view={view} range={range} />
            </div>
            <SegmentedControl label="Perioadă" value={range} options={RANGES} onChange={(r) => { setRange(r); setActive(null); }} className="h-9 w-[128px] shrink-0 [&_button]:text-footnote" />
          </div>
          <div className="flex flex-col gap-2">
            <LineChart
              points={view.points}
              comparison={view.comparison ?? undefined}
              activeIndex={active}
              onActiveChange={setActive}
              summary={summarise(current.label, view.points, range)}
              slots={view.points.length < Number(range) ? Number(range) : undefined}
              endDate={view.points[0] ? addDays(view.points[0].date, Number(range) - 1) : undefined}
            />
            {view.comparison ? <Legend range={range} /> : null}
          </div>
          <SourceBadge source={current.source} capturedAt={current.capturedAt} />
        </>
      ) : (
        <p className="text-subhead text-muted">Nu avem încă cifre pentru {current.label}.</p>
      )}
    </Card>
  );
}

function ChangeLine({ view, range }: { view: RangeView; range: Range }) {
  if (view.change === null) return <span className="text-footnote text-dim">Graficul pornește de pe {shortDate(view.points[0]?.date ?? view.since)} și crește în fiecare dimineață</span>;
  const { abs, pct } = view.change;
  const up = abs >= 0;
  const sign = up ? "+" : "−";
  const pctText = `${sign}${(Math.abs(pct * 100)).toFixed(Math.abs(pct) >= 0.1 ? 0 : 1).replace(".", ",")}%`;
  const when = view.days === Number(range) ? `în ${range === "30" ? "30 de" : range} zile` : `din ${shortDate(view.since)}`;
  return (
    <span className="flex flex-wrap items-center gap-2 text-footnote tabular-nums">
      <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 font-semibold", up ? "bg-ok/15 text-ok" : "bg-bad/15 text-bad")}>
        {up ? <TrendingUp className="size-3.5" aria-hidden="true" /> : <TrendingDown className="size-3.5" aria-hidden="true" />}
        {pctText}
      </span>
      <span className="text-dim">{sign}{full(Math.abs(abs))} {when}</span>
    </span>
  );
}

function Legend({ range }: { range: Range }) {
  return (
    <div className="flex gap-4 text-caption text-dim" aria-hidden="true">
      <span className="flex items-center gap-1.5"><span className="h-[3px] w-3.5 rounded-full bg-fg" />Ultimele {range === "30" ? "30 de" : range} zile</span>
      <span className="flex items-center gap-1.5"><span className="w-3.5 border-t-[1.5px] border-dashed border-dim" />Perioada dinainte</span>
    </div>
  );
}

/** Big headline number: full up to 99.999, short form above (128.4K). */
const compactOrFull = (n: number) => (Math.abs(n) >= 100_000 ? compact(n) : full(n));

/** When one platform has two series (followers and monthly listeners), name the metric. */
function shortMetric(s: Series) {
  const m = s.metric as string;
  if (m === "monthly_listeners") return "Ascultători";
  if (m === "followers") return "Urmăritori";
  if (m === "subscribers") return "Abonați";
  if (m === "streams") return "Stream-uri";
  return s.label;
}

type RangeView = {
  points: ChartPoint[];
  comparison: ChartPoint[] | null;
  change: { abs: number; pct: number } | null;
  days: number;
  since: string;
};

function sliceRange(all: ChartPoint[], days: number): RangeView {
  const sorted = [...all].sort((a, b) => a.date.localeCompare(b.date));
  const points = sorted.slice(-days);
  const before = sorted.slice(-days * 2, -days);
  const comparison = before.length === points.length && points.length > 1 ? before : null;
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

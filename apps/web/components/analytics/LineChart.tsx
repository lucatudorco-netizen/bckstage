"use client";
import { useMemo } from "react";
import { compact, full, shortDate } from "@/lib/format";
import { useElementWidth } from "./useElementWidth";

export type ChartPoint = { date: string; value: number };

type Props = {
  /** The artist's line, drawn in white. */
  points: ChartPoint[];
  /** Optional comparison (e.g. the period before), drawn in grey on the same x positions. */
  comparison?: ChartPoint[];
  activeIndex: number | null;
  onActiveChange: (i: number | null) => void;
  /** One sentence that says what the chart shows, for screen readers. */
  summary: string;
  height?: number;
};

const AXIS_W = 44;
const TOP = 10;
const X_LABEL_H = 22;

/**
 * Monochrome line chart in inline SVG (no chart library). Drag or use the
 * arrow keys to scrub; the parent shows the scrubbed value in its headline.
 */
export function LineChart({ points, comparison, activeIndex, onActiveChange, summary, height = 168 }: Props) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const plotW = Math.max(0, width - AXIS_W);
  const plotH = height - TOP - X_LABEL_H;

  const scale = useMemo(() => {
    const values = [...points, ...(comparison ?? [])].map((p) => p.value);
    const { lo, hi, ticks } = niceDomain(Math.min(...values), Math.max(...values));
    const n = points.length;
    const x = (i: number) => (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const y = (v: number) => TOP + plotH - ((v - lo) / (hi - lo)) * plotH;
    return { x, y, ticks };
  }, [points, comparison, plotW, plotH]);

  const path = (pts: ChartPoint[]) => pts.map((p, i) => `${i ? "L" : "M"}${scale.x(i).toFixed(1)},${scale.y(p.value).toFixed(1)}`).join("");
  const last = points.length - 1;
  const active = activeIndex ?? null;
  const tickFormat = (v: number) => (scale.ticks[scale.ticks.length - 1] >= 10_000 ? compact(v) : full(v));
  const xLabels = points.length > 20 ? [0, Math.round(last / 2), last] : [0, last];

  function indexFromX(clientX: number, el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    const rel = Math.min(Math.max(clientX - rect.left, 0), plotW);
    return points.length <= 1 ? 0 : Math.round((rel / plotW) * last);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const from = active ?? last;
      onActiveChange(Math.min(last, Math.max(0, from + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Home") onActiveChange(0);
    else if (e.key === "End") onActiveChange(last);
    else if (e.key === "Escape") onActiveChange(null);
  }

  const activePoint = active !== null ? points[active] : null;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={summary} className="block overflow-visible">
          {scale.ticks.map((t) => (
            <g key={t}>
              <line x1={0} x2={plotW} y1={scale.y(t)} y2={scale.y(t)} className="stroke-raised" strokeWidth={1} />
              <text x={width} y={scale.y(t)} dy="0.35em" textAnchor="end" className="fill-dim text-caption tabular-nums">
                {tickFormat(t)}
              </text>
            </g>
          ))}
          {xLabels.map((i) => (
            <text key={i} x={scale.x(i)} y={height - 4} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} className="fill-dim text-caption">
              {shortDate(points[i].date)}
            </text>
          ))}
          {comparison && comparison.length > 1 ? (
            <path d={path(comparison)} fill="none" className="stroke-dim" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
          ) : null}
          <path d={path(points)} fill="none" className="stroke-fg" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {activePoint && active !== null ? (
            <g>
              <line x1={scale.x(active)} x2={scale.x(active)} y1={TOP - 6} y2={TOP + plotH} className="stroke-line" strokeWidth={1} />
              {comparison?.[active] ? <circle cx={scale.x(active)} cy={scale.y(comparison[active].value)} r={4} className="fill-dim stroke-card" strokeWidth={2} /> : null}
              <circle cx={scale.x(active)} cy={scale.y(activePoint.value)} r={5} className="fill-fg stroke-card" strokeWidth={2} />
            </g>
          ) : (
            <circle cx={scale.x(last)} cy={scale.y(points[last].value)} r={4.5} className="fill-fg stroke-card" strokeWidth={2} />
          )}
        </svg>
      ) : null}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Scrub through the chart"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={active ?? last}
        aria-valuetext={`${shortDate(points[active ?? last].date)}: ${full(points[active ?? last].value)}`}
        onKeyDown={onKeyDown}
        onBlur={() => onActiveChange(null)}
        onPointerDown={(e) => onActiveChange(indexFromX(e.clientX, e.currentTarget))}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || e.buttons > 0) onActiveChange(indexFromX(e.clientX, e.currentTarget));
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && onActiveChange(null)}
        onPointerLeave={() => onActiveChange(null)}
        onPointerCancel={() => onActiveChange(null)}
        className="absolute top-0 left-0 rounded-inner [touch-action:pan-y] focus-visible:outline-offset-4"
        style={{ width: plotW, height: TOP + plotH }}
      />
    </div>
  );
}

/** Rounds the value range out to clean tick steps (about three gridlines). */
function niceDomain(min: number, max: number) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { lo: 0, hi: 1, ticks: [0, 1] };
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.05);
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 1e6) / 1e6);
  return { lo, hi, ticks };
}

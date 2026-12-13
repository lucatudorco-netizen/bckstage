"use client";
import { useId, useMemo } from "react";
import { compact, full, shortDate } from "@/lib/format";
import { useElementWidth } from "./useElementWidth";

export type ChartPoint = { date: string; value: number };

type Props = {
  points: ChartPoint[];
  comparison?: ChartPoint[];
  activeIndex: number | null;
  onActiveChange: (i: number | null) => void;
  summary: string;
  height?: number;
  /** Days the x axis spans when there is less history than the range: the line starts on the left and the rest stays empty. */
  slots?: number;
  /** Date of the last slot, labelled at the right end when `slots` leaves room. */
  endDate?: string;
};

const TOP = 44; // room for the reading label above the line
const X_LABEL_H = 22;
const AXIS_W = 40;

/** Smooth area chart: soft gradient under the line, the period before as a dashed line. Hover or drag to read a day; the rest of the line steps back. */
export function LineChart({ points, comparison, activeIndex, onActiveChange, summary, height = 196, slots, endDate }: Props) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const uid = useId().replace(/:/g, "");
  const gradientId = `${uid}-fill`;
  const clipId = `${uid}-clip`;
  const plotW = Math.max(0, width - AXIS_W);
  const plotH = height - TOP - X_LABEL_H;

  const scale = useMemo(() => {
    const values = [...points, ...(comparison ?? [])].map((p) => p.value);
    const { lo, hi, ticks } = niceDomain(Math.min(...values), Math.max(...values));
    const n = Math.max(points.length, slots ?? 0);
    const x = (i: number) => (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const y = (v: number) => TOP + plotH - ((v - lo) / (hi - lo)) * plotH;
    return { x, y, ticks };
  }, [points, comparison, plotW, plotH, slots]);

  const last = points.length - 1;
  const active = activeIndex ?? null;
  const tickFormat = (v: number) => (scale.ticks[scale.ticks.length - 1] >= 10_000 ? compact(v) : full(v));
  const spare = Boolean(slots && endDate && slots > points.length);
  const xLabels = [...new Set(points.length > 20 ? [0, Math.round(last / 2), last] : [0, last])].filter((i) => i === 0 || !spare || scale.x(i) > 64);

  const xy = (pts: ChartPoint[]) => pts.map((p, i) => [scale.x(i), scale.y(p.value)] as const);
  const line = smoothPath(xy(points));
  const area = points.length > 1 ? `${line}L${scale.x(last).toFixed(1)},${TOP + plotH}L0,${TOP + plotH}Z` : "";
  const before = comparison && comparison.length > 1 ? smoothPath(xy(comparison)) : null;

  function indexFromX(clientX: number, el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    const rel = Math.min(Math.max(clientX - rect.left, 0), plotW);
    const n = Math.max(points.length, slots ?? 0);
    return points.length <= 1 ? 0 : Math.min(last, Math.round((rel / plotW) * (n - 1)));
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

  const shown = active ?? last;
  const shownPoint = points[shown];
  const tipX = scale.x(shown);
  const tipY = scale.y(shownPoint.value);
  const beforePoint = active !== null ? comparison?.[active] ?? null : null;
  // With a single day of history the reading stays pinned on it: the chart starts today.
  const reading = active !== null || points.length === 1;
  // The bright part of the line runs up to the day being read; everything after it steps back.
  const clipW = reading ? tipX : plotW + 8;
  // Replays the draw-in when the series or range changes.
  const drawKey = `${points.length}:${points[0]?.date}:${points[last]?.value}`;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={summary} className="block overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.28} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          {scale.ticks.map((t) => (
            <g key={t}>
              <line x1={0} x2={plotW} y1={scale.y(t)} y2={scale.y(t)} className="stroke-raised" strokeWidth={1} strokeDasharray="2 4" />
              <text x={width} y={scale.y(t)} dy="0.35em" textAnchor="end" className="fill-dim text-caption tabular-nums">
                {tickFormat(t)}
              </text>
            </g>
          ))}
          {xLabels.map((i) => (
            <text key={i} x={scale.x(i)} y={height - 4} textAnchor={i === 0 ? "start" : i === last && !spare ? "end" : "middle"} className="fill-dim text-caption">
              {shortDate(points[i].date)}
            </text>
          ))}
          {spare && endDate ? (
            <text x={plotW} y={height - 4} textAnchor="end" className="fill-dim text-caption">
              {shortDate(endDate)}
            </text>
          ) : null}
          <clipPath id={clipId}>
            <rect x={-8} y={0} width={Math.max(0, clipW + 8)} height={height} className="transition-[width] duration-150 ease-out" />
          </clipPath>
          {before ? <path d={before} fill="none" className="stroke-dim" strokeWidth={1.25} strokeDasharray="3 4" strokeLinecap="round" opacity={0.7} /> : null}
          <g key={drawKey}>
            {area ? <path d={area} fill={`url(#${gradientId})`} className="text-fg chart-fade" /> : null}
            <path d={line} fill="none" className="stroke-fg opacity-30" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <path d={line} fill="none" pathLength={1} clipPath={`url(#${clipId})`} className="chart-draw stroke-fg" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          </g>

          {reading ? <line x1={tipX} x2={tipX} y1={TOP - 6} y2={TOP + plotH} className="stroke-fg/40 transition-[x1,x2] duration-150 ease-out" strokeWidth={1} /> : null}
          {reading && beforePoint ? (
            <circle cx={tipX} cy={scale.y(beforePoint.value)} r={3} className="fill-bg stroke-dim" strokeWidth={1.5} />
          ) : null}
          <circle cx={tipX} cy={tipY} r={reading ? 5 : 4} className="fill-fg stroke-card transition-[r] duration-200" strokeWidth={2.5} />
        </svg>
      ) : null}

      {width > 0 && reading ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 flex items-baseline gap-2 whitespace-nowrap rounded-inner bg-raised px-2.5 py-1.5 text-caption tabular-nums shadow-[inset_0_0_0_1px_rgb(242_239_233/0.1),0_8px_24px_-8px_rgb(0_0_0/0.8)] animate-in fade-in duration-150"
          style={{ left: Math.min(Math.max(tipX, 70), plotW - 70), transform: "translateX(-50%)" }}
        >
          <span className="text-dim">{shortDate(shownPoint.date)}</span>
          <span className="font-semibold text-fg">{full(shownPoint.value)}</span>
          {beforePoint ? <span className="text-dim">înainte {full(beforePoint.value)}</span> : null}
        </div>
      ) : null}

      <div
        role="slider"
        tabIndex={0}
        aria-label="Parcurge graficul"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={shown}
        aria-valuetext={`${shortDate(shownPoint.date)}: ${full(shownPoint.value)}`}
        onKeyDown={onKeyDown}
        onBlur={() => onActiveChange(null)}
        onPointerDown={(e) => {
          const i = indexFromX(e.clientX, e.currentTarget);
          // A tap on the day already shown puts the chart back; any other tap or drag reads that day.
          if (e.pointerType !== "mouse" && i === active) onActiveChange(null);
          else onActiveChange(i);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || e.buttons > 0) onActiveChange(indexFromX(e.clientX, e.currentTarget));
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && onActiveChange(null)}
        className="absolute top-0 left-0 rounded-inner [touch-action:pan-y] focus-visible:outline-offset-4"
        style={{ width: plotW, height: TOP + plotH }}
      />
    </div>
  );
}

/** Monotone cubic curve (Fritsch–Carlson): smooth, but never overshoots the real values. */
function smoothPath(pts: readonly (readonly [number, number])[]) {
  const n = pts.length;
  if (n === 0) return "";
  if (n < 3) return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const dx = (i: number) => pts[i + 1][0] - pts[i][0];
  const slope = (i: number) => (pts[i + 1][1] - pts[i][1]) / dx(i);
  const m: number[] = new Array(n);
  m[0] = slope(0);
  m[n - 1] = slope(n - 2);
  for (let i = 1; i < n - 1; i++) {
    const a = slope(i - 1);
    const b = slope(i);
    m[i] = a * b <= 0 ? 0 : (3 * (dx(i - 1) + dx(i))) / ((2 * dx(i) + dx(i - 1)) / a + (dx(i) + 2 * dx(i - 1)) / b);
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx(i) / 3;
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    d += `C${(x0 + h).toFixed(1)},${(y0 + m[i] * h).toFixed(1)} ${(x1 - h).toFixed(1)},${(y1 - m[i + 1] * h).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

function niceDomain(min: number, max: number) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { lo: 0, hi: 1, ticks: [0, 1] };
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.05);
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / 2;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 1e6) / 1e6);
  return { lo, hi, ticks };
}

import { compact, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Point = { date: string; value: number };

/**
 * Monochrome sparkline. The last `highlight` points (the recent window the
 * radar compares) are drawn in white, the history before them in grey.
 */
export function Sparkline({
  points,
  label,
  highlight = 7,
  width = 96,
  height = 36,
  className,
}: {
  points: Point[];
  label: string;
  highlight?: number;
  width?: number;
  height?: number;
  className?: string;
}) {
  if (points.length < 2) return null;
  const pad = 3;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (points.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const coords = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`);
  const split = Math.max(0, points.length - 1 - highlight);
  const history = `M${coords.slice(0, split + 1).join("L")}`;
  const recent = `M${coords.slice(split).join("L")}`;
  const first = points[0]!;
  const last = points[points.length - 1]!;
  const aria = `${label}: ${compact(first.value)} pe ${shortDate(first.date)}, ${compact(last.value)} pe ${shortDate(last.date)}`;

  return (
    <svg role="img" aria-label={aria} width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cn("shrink-0 overflow-visible", className)}>
      <path d={history} fill="none" className="stroke-dim" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={recent} fill="none" className="stroke-fg" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(last.value)} r={3} className="fill-fg" />
    </svg>
  );
}

/**
 * Breakout Radar (plan/00, label view): growth is accelerating when the slope
 * of the last 7 days is well above the 30-day slope. Plain code, no LLM.
 */
export type Point = { date: string; value: number };

/** Average daily change over the last `days` points. */
export function slope(points: Point[], days: number): number {
  const window = points.slice(-(days + 1));
  if (window.length < 2) return 0;
  return (window[window.length - 1]!.value - window[0]!.value) / (window.length - 1);
}

/** 7d slope / 30d slope. >1.5 counts as a breakout; ≤0 when not growing. */
export function acceleration(points: Point[]): number {
  const s30 = slope(points, 30);
  const s7 = slope(points, 7);
  if (s30 <= 0) return s7 > 0 ? 2 : 0;
  return s7 / s30;
}

export const BREAKOUT_THRESHOLD = 1.5;

/** up / flat / down from the 7-day relative change. */
export function trendOf(points: Point[]): "up" | "flat" | "down" {
  const window = points.slice(-8);
  if (window.length < 2 || window[0]!.value === 0) return "flat";
  const change = (window[window.length - 1]!.value - window[0]!.value) / window[0]!.value;
  return change > 0.02 ? "up" : change < -0.005 ? "down" : "flat";
}

/** Key moments as plain code: stream thresholds about to be crossed, release anniversaries, shows in the artist's top cities. */
import { addDays, daysBetween } from "../lib/dates";

export const THRESHOLDS = [1_000, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

export type MetricPoint = { date: string; value: number };

export function crossedThreshold(points: MetricPoint[]): { threshold: number; date: string } | null {
  if (points.length < 2) return null;
  let found: { threshold: number; date: string } | null = null;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!.value;
    const cur = points[i]!.value;
    for (const t of THRESHOLDS) if (prev < t && cur >= t) found = { threshold: t, date: points[i]!.date };
  }
  return found;
}

export function nextThresholdETA(points: MetricPoint[], horizonDays = 21): { threshold: number; date: string } | null {
  const last = points[points.length - 1];
  const weekAgo = points[points.length - 8];
  if (!last || !weekAgo) return null;
  const perDay = (last.value - weekAgo.value) / 7;
  if (perDay <= 0) return null;
  const next = THRESHOLDS.find((t) => t > last.value);
  if (!next) return null;
  const days = Math.ceil((next - last.value) / perDay);
  return days <= horizonDays ? { threshold: next, date: addDays(last.date, days) } : null;
}

export const formatCount = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 1_000 ? `${n / 1_000}K` : String(n));

export function releaseAnniversaries(releases: { title: string; releaseDate: string }[], from: string, to: string) {
  const out: { date: string; title: string; years: number }[] = [];
  for (const r of releases) {
    for (let years = 1; years <= 10; years++) {
      const date = `${Number(r.releaseDate.slice(0, 4)) + years}${r.releaseDate.slice(4)}`;
      if (date >= from && date <= to) out.push({ date, title: r.title, years });
    }
  }
  return out;
}

/** Same day next month (clamped to the month's last day), as YYYY-MM-DD. */
export function addOneMonth(date: string): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** "O lună de la …": one month after a release or a show, when that day falls in [from, to]. */
export function monthAfter(events: { kind: "release" | "show"; title: string; date: string }[], from: string, to: string) {
  return events
    .map((e) => ({ ...e, on: addOneMonth(e.date) }))
    .filter((e) => e.on >= from && e.on <= to)
    .map((e) => ({ date: e.on, kind: e.kind, title: e.title, since: e.date }));
}

export const isWithin = (date: string, from: string, days: number) => {
  const d = daysBetween(from, date);
  return d >= 0 && d <= days;
};

const normalizeCity = (c: string) =>
  c
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

export function isTopCity(city: string, topCities: string[]) {
  const c = normalizeCity(city);
  return topCities.some((t) => {
    const n = normalizeCity(t);
    return n === c || n.startsWith(c) || c.startsWith(n);
  });
}

export function showMoment(show: { city: string; venue: string | null }, topCity: boolean) {
  return {
    title: show.venue ? `Concert la ${show.venue}, ${show.city}` : `Concert în ${show.city}`,
    why: topCity
      ? `${show.city} e printre orașele tale de top. Postează un clip de la repetiție și linkul de bilete.`
      : `Live${show.venue ? ` la ${show.venue}` : ""}. Postează de la repetiție și din seara concertului.`,
  };
}

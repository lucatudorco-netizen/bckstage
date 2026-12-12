/** Date helpers that respect the artist's timezone (default Europe/Bucharest). */

export const DEFAULT_TZ = "Europe/Bucharest";

/** Today's calendar date (`YYYY-MM-DD`) in a timezone. */
export function todayIn(tz: string = DEFAULT_TZ, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Adds days to a `YYYY-MM-DD` date (calendar math, no timezone involved). */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `a` to `b` (`b - a`). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayOf(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** Offset of `tz` from UTC at a given instant, in minutes (e.g. +120 for EET). */
function offsetMinutes(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** The instant of a local date + `HH:MM` in `tz`. */
export function zonedInstant(day: string, time: string, tz: string = DEFAULT_TZ): Date {
  const guess = new Date(`${day}T${time}:00Z`);
  return new Date(guess.getTime() - offsetMinutes(tz, guess) * 60_000);
}

/** Romanian weekday names, 0 = Monday (what the artist reads, plan/20). */
export const WEEKDAYS_RO = ["luni", "marți", "miercuri", "joi", "vineri", "sâmbătă", "duminică"];
const WEEKDAYS_EN = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const WEEKDAYS_RO_PLAIN = ["luni", "marti", "miercuri", "joi", "vineri", "sambata", "duminica"];

/** 0 = Monday … 6 = Sunday for an English or Romanian day name (full or short, any case); -1 when unknown. */
export function weekdayIndex(name: string): number {
  const n = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\.$/, "");
  if (!n) return -1;
  for (const list of [WEEKDAYS_EN, WEEKDAYS_RO_PLAIN]) {
    const i = list.findIndex((d) => d === n || (n.length >= 3 && d.startsWith(n)));
    if (i >= 0) return i;
  }
  return -1;
}

/** "Saturday" / "sâmbătă" / "Sat" → "sâmbătă". Unknown names are returned as-is. */
export function weekdayRo(name: string): string {
  const i = weekdayIndex(name);
  return i >= 0 ? WEEKDAYS_RO[i]! : name;
}

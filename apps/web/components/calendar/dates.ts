/** Local-calendar date helpers. Dates travel as `YYYY-MM-DD` strings, like the API. */

const pad = (n: number) => String(n).padStart(2, "0");

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon avoids DST edges when we add days. */
export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export const todayIso = () => toIso(new Date());

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

/** First day of the month that contains `iso`, as `YYYY-MM-01`. */
export const monthOf = (iso: string) => `${iso.slice(0, 7)}-01`;

export function addMonths(monthIso: string, months: number): string {
  const d = fromIso(monthOf(monthIso));
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return toIso(d);
}

/** Monday-first grid that covers the whole month: 5 or 6 rows of 7 days. */
export function monthGrid(monthIso: string): string[] {
  const first = fromIso(monthOf(monthIso));
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = addDays(toIso(first), -mondayOffset);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12);
  const cells = mondayOffset + last.getDate();
  const total = Math.ceil(cells / 7) * 7;
  return Array.from({ length: total }, (_, i) => addDays(start, i));
}

/** "Decembrie 2026". */
export function monthTitle(monthIso: string): string {
  const s = fromIso(monthIso).toLocaleDateString("ro-RO", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const weekdayInitial = (iso: string) => fromIso(iso).toLocaleDateString("ro-RO", { weekday: "narrow" }).toUpperCase();

export const dayNumber = (iso: string) => fromIso(iso).getDate();

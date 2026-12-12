/** Local-calendar date helpers. Dates travel as `YYYY-MM-DD`, like the API. */

const pad = (n: number) => String(n).padStart(2, "0");

const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = () => toIso(new Date());

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y!, m! - 1, d!, 12);
  date.setDate(date.getDate() + days);
  return toIso(date);
}

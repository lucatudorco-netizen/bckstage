import { daysBetween } from "../lib/dates";

type Planned = { id: string; kind: string; status: string; date: string };

export function overduePosts<T extends Planned>(rows: T[], today: string): T[] {
  return rows.filter((r) => r.kind === "content" && r.status === "approved" && r.date < today);
}

export function quietThreshold(postsPerWeek: number): number {
  if (postsPerWeek <= 0) return 7;
  return Math.min(14, Math.max(3, Math.round((7 / postsPerWeek) * 2)));
}

export function daysQuiet(lastPostDay: string | null, today: string): number | null {
  return lastPostDay ? daysBetween(lastPostDay, today) : null;
}

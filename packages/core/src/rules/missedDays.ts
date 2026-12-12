/**
 * Missed posts and quiet streaks. Plain code, used by reminders.tick.
 */
import { daysBetween } from "../lib/dates";

type Planned = { id: string; kind: string; status: string; date: string };

/** Content posts still `approved` whose day has passed: they become `missed`. */
export function overduePosts<T extends Planned>(rows: T[], today: string): T[] {
  return rows.filter((r) => r.kind === "content" && r.status === "approved" && r.date < today);
}

/**
 * Quiet streak threshold from the artist's own rhythm: about twice their
 * usual gap between posts, between 3 and 14 days.
 */
export function quietThreshold(postsPerWeek: number): number {
  if (postsPerWeek <= 0) return 7;
  return Math.min(14, Math.max(3, Math.round((7 / postsPerWeek) * 2)));
}

/** Days since the last post (null when the artist never posted). */
export function daysQuiet(lastPostDay: string | null, today: string): number | null {
  return lastPostDay ? daysBetween(lastPostDay, today) : null;
}

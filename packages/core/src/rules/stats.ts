/**
 * Post statistics computed in code before any LLM sees them (plan/03:
 * "Agent 1 receives numbers already computed, so it can't invent stats").
 */

export type PostForStats = {
  id: string;
  format: string | null;
  platform: string;
  views: number | null;
  postedAt: Date;
};

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Each post's views as a multiple of the artist's median views on that platform. */
export function multiplesVsMedian(posts: PostForStats[]): Map<string, number> {
  const byPlatform = new Map<string, number[]>();
  for (const p of posts) if (p.views != null) byPlatform.set(p.platform, [...(byPlatform.get(p.platform) ?? []), p.views]);
  const medians = new Map([...byPlatform].map(([k, v]) => [k, median(v)]));
  const out = new Map<string, number>();
  for (const p of posts) {
    const m = medians.get(p.platform);
    if (p.views != null && m) out.set(p.id, p.views / m);
  }
  return out;
}

export type FormatStat = { format: string; posts: number; medianMultiple: number; share: number; postIds: string[] };

/** Median multiple and share of posts per format, best first. */
export function statsByFormat(posts: PostForStats[]): FormatStat[] {
  const multiples = multiplesVsMedian(posts);
  const groups = new Map<string, PostForStats[]>();
  for (const p of posts) {
    const key = p.format ?? "other";
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups]
    .map(([format, list]) => ({
      format,
      posts: list.length,
      // Posts without views are left out of the multiple instead of counting as 0.
      medianMultiple: median(list.flatMap((p) => (multiples.has(p.id) ? [multiples.get(p.id)!] : []))),
      share: list.length / posts.length,
      postIds: list.map((p) => p.id),
    }))
    .sort((a, b) => b.medianMultiple - a.medianMultiple);
}

/** Posts per week over the span covered by the posts. */
export function postsPerWeek(posts: PostForStats[]): number {
  if (posts.length < 2) return posts.length;
  const times = posts.map((p) => p.postedAt.getTime());
  const weeks = Math.max(1, (Math.max(...times) - Math.min(...times)) / (7 * 86_400_000));
  return posts.length / weeks;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Local weekday (0 = Monday) and HH:00 of an instant in a timezone. */
function localSlot(at: Date, tz: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", hour: "2-digit", hourCycle: "h23" }).formatToParts(at);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Monday";
  const hour = parts.find((p) => p.type === "hour")?.value ?? "12";
  return { day: weekday, hour: `${hour}:00` };
}

/**
 * Best posting slot per platform: the weekday + hour whose posts have the
 * highest median multiple (needs ≥2 posts in the slot, else the single best post).
 */
export function bestSlots(posts: PostForStats[], tz: string): { platform: string; day: string; hour: string; postIds: string[] }[] {
  const multiples = multiplesVsMedian(posts);
  const byPlatform = new Map<string, PostForStats[]>();
  for (const p of posts) byPlatform.set(p.platform, [...(byPlatform.get(p.platform) ?? []), p]);
  const out: { platform: string; day: string; hour: string; postIds: string[] }[] = [];
  for (const [platform, list] of byPlatform) {
    const slots = new Map<string, PostForStats[]>();
    for (const p of list) {
      const s = localSlot(p.postedAt, tz);
      const key = `${s.day}|${s.hour}`;
      slots.set(key, [...(slots.get(key) ?? []), p]);
    }
    const ranked = [...slots]
      .map(([key, ps]) => ({ key, ps, score: median(ps.flatMap((p) => (multiples.has(p.id) ? [multiples.get(p.id)!] : []))), n: ps.length }))
      .sort((a, b) => (b.n >= 2 ? 1 : 0) - (a.n >= 2 ? 1 : 0) || b.score - a.score);
    const best = ranked[0];
    if (!best) continue;
    const [day, hour] = best.key.split("|") as [string, string];
    out.push({ platform, day, hour, postIds: best.ps.map((p) => p.id) });
  }
  return out;
}

export const WEEKDAYS = DAYS;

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
      medianMultiple: median(list.map((p) => multiples.get(p.id) ?? 0)),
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

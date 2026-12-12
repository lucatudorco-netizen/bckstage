import { addDays, weekdayOf, zonedInstant, DEFAULT_TZ } from "../lib/dates";
import { demoId, seededRandom } from "../lib/demo-id";
import { median, statsByFormat } from "../rules/stats";
import { times, vsUsual } from "../agents/refs";
import type { ArtistFixture, FixtureContext, GeneratedPost } from "./types";

const URL_BASE: Record<string, string> = {
  tiktok: "https://www.tiktok.com/@",
  instagram: "https://www.instagram.com/",
  youtube: "https://www.youtube.com/@",
  facebook: "https://www.facebook.com/",
  spotify: "https://open.spotify.com/artist/",
};

const PLATFORM: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", facebook: "Facebook", spotify: "Spotify" };

/** Generates the artist's post history: deterministic, relative to `today`. */
export function generatePosts(fx: ArtistFixture, today: string): GeneratedPost[] {
  const rand = seededRandom(`${fx.key}/posts`);
  const totalWeight = fx.pillars.reduce((s, p) => s + p.weight, 0);
  const posts: GeneratedPost[] = [];

  // Walk back from yesterday, taking the artist's posting slots, until we have postCount posts.
  let day = addDays(today, -1);
  let guard = 0;
  while (posts.length < fx.postCount && guard++ < fx.spanDays * 2) {
    const slot = fx.slots.find((s) => s.weekday === weekdayOf(day));
    if (slot) {
      const index = posts.length;
      let r = rand() * totalWeight;
      const pillar = fx.pillars.find((p) => (r -= p.weight) < 0) ?? fx.pillars[0]!;
      const platform = pillar.platforms[index % pillar.platforms.length]!;
      const noise = 0.7 + rand() * 0.6;
      const hit = fx.hits.includes(index) ? 2.5 : 1;
      const views = Math.round((fx.baseViews[platform] ?? 1000) * pillar.multiplier * noise * hit);
      const key = `${fx.key}/post/${index}`;
      posts.push({
        id: demoId(key),
        key,
        index,
        platform,
        format: pillar.key,
        caption: pillar.captions[index % pillar.captions.length]!,
        postedAt: zonedInstant(day, slot.time, DEFAULT_TZ),
        views,
        likes: Math.round(views * (0.06 + rand() * 0.05)),
        comments: Math.round(views * (0.004 + rand() * 0.004)),
        shares: Math.round(views * (0.005 + rand() * 0.01)),
        sound: pillar.sounds ? pillar.sounds[index % pillar.sounds.length]! : null,
        url: `${URL_BASE[platform] ?? ""}${fx.handles[platform] ?? fx.key}/demo-${index}`,
      });
    }
    day = addDays(day, -1);
  }
  return posts;
}

/** Everything the fixture's persona/plan/daily functions can cite. */
export function buildContext(fx: ArtistFixture, today: string): FixtureContext {
  const posts = generatePosts(fx, today);
  const stats = statsByFormat(
    posts.map((p) => ({ id: p.id, format: p.format, platform: p.platform, views: p.views, postedAt: p.postedAt })),
  );
  const pillarName = (key: string) => fx.pillars.find((p) => p.key === key)?.name ?? key;
  const x = times;
  const top = (n: number, pillarKey?: string) =>
    posts
      .filter((p) => !pillarKey || p.format === pillarKey)
      .sort((a, b) => b.views - a.views)
      .slice(0, n);
  const multiple = (key: string) => stats.find((s) => s.format === key)?.medianMultiple ?? 0;
  const postRef = (post: GeneratedPost, label?: string) => ({
    type: "post" as const,
    id: post.id,
    label: label ?? `${pillarName(post.format)} pe ${PLATFORM[post.platform] ?? post.platform}: ${post.views.toLocaleString("ro-RO")} vizualizări`,
  });
  const releaseDate = addDays(today, fx.release.offset);
  return {
    today,
    artistId: demoId(`${fx.key}/artist`),
    releaseId: demoId(`${fx.key}/release`),
    releaseDate,
    goalId: demoId(`${fx.key}/goal`),
    posts,
    stats,
    multiple,
    share: (key) => stats.find((s) => s.format === key)?.share ?? 0,
    top,
    postRef,
    pillarRefs: (key, n = 2) => [
      { type: "metric", id: `${demoId(`${fx.key}/artist`)}:format:${key}`, label: `${pillarName(key)}: ${vsUsual(multiple(key))}` },
      ...top(n, key).map((p) => postRef(p)),
    ],
    metricRef: (metric, label, subject) => ({
      type: "metric",
      id: `${demoId(`${fx.key}/artist`)}:${metric}${subject ? `:${subject}` : ""}`,
      label,
    }),
    releaseRef: (label) => ({ type: "release", id: demoId(`${fx.key}/release`), label }),
    x,
    vs: (key) => vsUsual(multiple(key)),
    growth: (metric, subject) => {
      const def = fx.metrics.find((m) => m.metric === metric && (m.subject ?? undefined) === subject);
      const series = def ? metricSeries(fx, def, today) : [];
      const last = series[series.length - 1]?.value ?? 0;
      const weekAgo = series.find((p) => p.day === addDays(today, -7))?.value ?? null;
      return { today: last, weekAgo, change: weekAgo ? (last - weekAgo) / weekAgo : null };
    },
    pct: (change) => (change == null ? "—" : `${change >= 0 ? "+" : "−"}${Math.round(Math.abs(change) * 100)}%`),
    short: (n) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n)),
  };
}

/** Daily values for a metric series, oldest first. */
export function metricSeries(
  fx: ArtistFixture,
  series: ArtistFixture["metrics"][number],
  today: string,
  days = 30,
): { day: string; value: number }[] {
  const rand = seededRandom(`${fx.key}/metric/${series.metric}/${series.subject ?? ""}`);
  const out: { day: string; value: number }[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const v = series.curve
      ? series.curve(d)
      : (series.today / Math.pow(1 + series.dailyGrowth, d)) * (d === 0 ? 1 : 1 + (rand() - 0.5) * 0.004);
    if (v != null) out.push({ day: addDays(today, -d), value: Math.round(v) });
  }
  return out;
}

export { median };

/** Stable id of a fixture's planned post, keyed by its day offset (unique per artist). */
export function plannedPostId(artistKey: string, offset: number): string {
  return demoId(`${artistKey}/planned/${offset}`);
}

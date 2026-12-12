/**
 * Agent inputs built from the demo fixtures only (no DB, no network), for
 * the eval / demo-check scripts. Mirrors what the worker pipelines pass.
 */
import { buildContext, demoTrends, metricSeries, plannedPostId, type ArtistFixture, type FixtureContext } from "../../fixtures";
import { addDays, DEFAULT_TZ, zonedInstant } from "../../lib/dates";
import { demoId } from "../../lib/demo-id";
import { releaseDeadlines } from "../../rules/releaseDeadlines";
import { median, multiplesVsMedian, postsPerWeek } from "../../rules/stats";
import type { ArtistStats, CalendarContext, PreferenceInput, TimelineInput, TrendInput } from "../types";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function localSlot(at: Date): { day: string; hour: string } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: DEFAULT_TZ, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: get("weekday"), hour: `${get("hour")}:${get("minute")}` };
}

/** Best weekday+hour per platform: the slot with the highest median views (2+ posts when possible). */
export function bestSlotsOf(posts: ArtistStats["posts"]): ArtistStats["bestSlots"] {
  const groups = new Map<string, { platform: string; day: string; hour: string; views: number[]; ids: string[] }>();
  for (const p of posts) {
    if (p.views == null) continue;
    const { day, hour } = localSlot(new Date(p.postedAt));
    const key = `${p.platform}|${day}|${hour}`;
    const g = groups.get(key) ?? { platform: p.platform, day, hour, views: [], ids: [] };
    g.views.push(p.views);
    g.ids.push(p.id);
    groups.set(key, g);
  }
  const byPlatform = new Map<string, typeof groups extends Map<string, infer G> ? G[] : never>();
  for (const g of groups.values()) byPlatform.set(g.platform, [...(byPlatform.get(g.platform) ?? []), g]);
  return [...byPlatform.values()]
    .map((list) => {
      const pool = list.some((g) => g.ids.length >= 2) ? list.filter((g) => g.ids.length >= 2) : list;
      return pool.sort((a, b) => median(b.views) - median(a.views))[0]!;
    })
    .sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day))
    .map((g) => ({ platform: g.platform, day: g.day, hour: g.hour, postIds: g.ids.slice(0, 3) }));
}

export function statsFromFixture(fx: ArtistFixture, ctx: FixtureContext): ArtistStats {
  const multiples = multiplesVsMedian(ctx.posts.map((p) => ({ id: p.id, format: p.format, platform: p.platform, views: p.views, postedAt: p.postedAt })));
  const posts = ctx.posts.map((p) => ({
    id: p.id,
    platform: p.platform,
    format: p.format,
    caption: p.caption,
    postedAt: p.postedAt.toISOString(),
    views: p.views,
    likes: p.likes,
    comments: p.comments,
    shares: p.shares,
    sound: p.sound,
    multiple: multiples.get(p.id) ?? null,
  }));
  const capturedAt = zonedInstant(ctx.today, "06:00", DEFAULT_TZ).toISOString();
  const metrics = fx.metrics.map((s) => {
    const series = metricSeries(fx, s, ctx.today);
    const last = series[series.length - 1];
    const weekAgo = series.find((x) => x.day === addDays(ctx.today, -7));
    // Week-over-week change computed from the series itself, never hardcoded.
    const delta7d = last && weekAgo && weekAgo.value > 0 ? (last.value - weekAgo.value) / weekAgo.value : null;
    return { platform: s.platform, metric: s.metric, subject: s.subject ?? null, value: last?.value ?? s.today, delta7d, source: "demo", capturedAt };
  });
  const golden = fx.persona(ctx);
  return {
    artist: { id: ctx.artistId, name: fx.name, genre: fx.genre, city: fx.city, isDemo: true, demoKey: fx.key },
    posts,
    formats: ctx.stats,
    postsPerWeek: postsPerWeek(ctx.posts.map((p) => ({ id: p.id, format: p.format, platform: p.platform, views: p.views, postedAt: p.postedAt }))),
    bestSlots: bestSlotsOf(posts),
    metrics,
    missing: golden.dataGaps.map((g) => g.what),
  };
}

/** One plan request per demo artist, like the timeline wizard would send. */
export function timelineFromFixture(fx: ArtistFixture, ctx: FixtureContext): TimelineInput {
  const today = ctx.today;
  if (fx.release.offset > 0) {
    return {
      type: "release_campaign",
      goal: fx.goal.title,
      periodStart: today,
      periodEnd: addDays(ctx.releaseDate, 7),
      postsCount: 9,
      release: { title: fx.release.title, date: ctx.releaseDate },
    };
  }
  return {
    type: "growth",
    goal: fx.goal.title,
    periodStart: today,
    periodEnd: addDays(today, 20),
    postsCount: 7,
    release: fx.release.offset > -30 ? { title: fx.release.title, date: ctx.releaseDate } : null,
  };
}

export function calendarFromFixture(fx: ArtistFixture, ctx: FixtureContext): CalendarContext {
  const releaseRef = ctx.releaseRef(`${fx.release.title} release`);
  const fixed: CalendarContext["fixed"] = [
    ...releaseDeadlines(ctx.releaseDate, fx.release.title)
      .filter((d) => d.date >= ctx.today)
      .map((d) => ({ date: d.date, kind: "deadline" as const, title: d.title, ref: releaseRef })),
    ...fx.keyMoments(ctx).map((m) => ({ date: addDays(ctx.today, m.offset), kind: "key_moment" as const, title: m.title })),
  ];
  // Already-planned content posts after today block their days (today's post stays: the plan starts today).
  const taken = fx
    .planned(ctx)
    .filter((p) => p.offset > 0)
    .map((p) => ({ date: addDays(ctx.today, p.offset), title: p.title }));
  return { today: ctx.today, fixed, taken };
}

export const trendsFromFixtures = (): TrendInput[] =>
  demoTrends.map((t, i) => ({ id: demoId(`trend/${i}`), platform: t.platform, kind: t.kind, name: t.name, genre: t.genre, growth: t.growth }));

export const preferencesFromFixture = (fx: ArtistFixture): PreferenceInput[] => fx.preferences.map((p) => ({ ...p }));

/** Inputs of dailyInsights for today, from the fixture's planned posts (content posts only). */
export function dailyFromFixture(fx: ArtistFixture, ctx: FixtureContext) {
  const planned = fx.planned(ctx);
  const today = planned.find((p) => p.offset === 0);
  const missed = planned.find((p) => p.offset === -1 && p.status === "missed") ?? null;
  const next = releaseDeadlines(ctx.releaseDate, fx.release.title).find((d) => d.date >= ctx.today) ?? null;
  return {
    todayPost: today ? { id: plannedPostId(fx.key, 0), title: today.title, format: today.format, status: today.status } : null,
    missedYesterday: missed ? { id: plannedPostId(fx.key, -1), title: missed.title } : null,
    nextDeadline: next ? { date: next.date, title: next.title } : null,
    goal: { title: fx.goal.title, target: fx.goal.target, current: null },
  };
}

export { buildContext };

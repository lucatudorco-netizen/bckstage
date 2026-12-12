import { and, desc, eq, gte, inArray, isNull, or } from "drizzle-orm";
import type { Analytics, Platform, Series } from "../contracts";
import { db } from "../db/client";
import { metricSnapshots, plannedPosts, posts, trends } from "../db/schema";
import { addDays, todayIn } from "../lib/dates";
import { consistencyOf } from "../rules/consistency";
import { multiplesVsMedian } from "../rules/stats";
import { getArtist, goalsFor } from "./artist";
import { latestInsights } from "./home";
import { toPostSummary, toTrend } from "./mappers";
import { metricLabel, metricSeries, platformName } from "./metrics";

const humanize = (format: string | null) => (format ? format.replace(/_/g, " ") : "post");

export async function artistConsistency(artistId: string, today: string, days = 30) {
  const rows = await db
    .select({ kind: plannedPosts.kind, status: plannedPosts.status, date: plannedPosts.date })
    .from(plannedPosts)
    .where(and(eq(plannedPosts.artistId, artistId), gte(plannedPosts.date, addDays(today, -days))));
  return consistencyOf(rows, today);
}

/** Every growth series we have for the artist (followers, listeners, track streams). */
export async function growthSeries(artistId: string): Promise<Series[]> {
  const keys = await db
    .selectDistinct({ platform: metricSnapshots.platform, metric: metricSnapshots.metric, subject: metricSnapshots.subject })
    .from(metricSnapshots)
    .where(and(eq(metricSnapshots.artistId, artistId), inArray(metricSnapshots.metric, ["followers", "subscribers", "monthly_listeners", "streams"])));
  const series = await Promise.all(
    keys.map((k) =>
      metricSeries({ artistId, platform: k.platform as Platform, metric: k.metric, subject: k.subject, label: metricLabel(k.platform as Platform, k.metric, k.subject) }),
    ),
  );
  return series.filter((s): s is Series => s !== null);
}

/**
 * Read-side for GET /api/analytics. analytics.daily (B7) will precompute this
 * into daily_insights.analytics; until then it's computed here from the DB.
 */
export async function getAnalytics(artistId: string): Promise<Analytics> {
  const artist = await getArtist(artistId);
  const today = todayIn(artist.timezone);
  const since = new Date(Date.now() - 60 * 86_400_000);

  const [insights, growth, goals, recentPosts, consistency, trendRows] = await Promise.all([
    latestInsights(artistId),
    growthSeries(artistId),
    goalsFor(artistId, true),
    db.select().from(posts).where(and(eq(posts.artistId, artistId), gte(posts.postedAt, since))).orderBy(desc(posts.postedAt)),
    artistConsistency(artistId, today),
    db
      .select()
      .from(trends)
      .where(or(eq(trends.genre, artist.genre), isNull(trends.genre), eq(trends.kind, "breakout_artist")))
      .orderBy(desc(trends.growth)),
  ]);

  const multiples = multiplesVsMedian(
    recentPosts.map((p) => ({ id: p.id, format: p.format, platform: p.platform, views: p.views, postedAt: p.postedAt })),
  );
  const whatWorked = recentPosts
    .filter((p) => multiples.has(p.id))
    .sort((a, b) => multiples.get(b.id)! - multiples.get(a.id)!)
    .slice(0, 3)
    .map((p) => {
      const multiple = Number(multiples.get(p.id)!.toFixed(1));
      return {
        post: toPostSummary(p),
        multiple,
        why: `Your ${humanize(p.format)} got ${multiple}× your usual views on ${platformName(p.platform)}.`,
      };
    });

  return {
    updatedAt: (insights?.createdAt ?? new Date()).toISOString(),
    growth,
    goalProgress: goals[0] ?? null,
    whatWorked,
    consistency,
    breakouts: trendRows.filter((t) => t.kind === "breakout_artist").map(toTrend),
    trends: trendRows
      .filter((t) => t.kind !== "breakout_artist")
      .slice(0, 5)
      .map((t) => ({
        trend: toTrend(t),
        fitsBecause: t.genre
          ? `Growing in ${t.genre} this week. Only worth it with your own track on top.`
          : "Growing across genres this week. Only worth it if it fits a format you already do.",
      })),
    recommendations: insights?.recommendations ?? [],
  };
}

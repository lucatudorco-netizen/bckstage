import { and, desc, eq, gte, inArray, isNull, or } from "drizzle-orm";
import type { Analytics, Platform, Series } from "../contracts";
import { db } from "../db/client";
import { metricSnapshots, plannedPosts, posts, preferences, trends } from "../db/schema";
import { addDays, todayIn } from "../lib/dates";
import { consistencyOf } from "../rules/consistency";
import { multiplesVsMedian } from "../rules/stats";
import { trendFit } from "../rules/trendFit";
import { getArtist, goalsFor, latestPersona } from "./artist";
import { latestInsights } from "./home";
import { topSongsFor } from "./topSongs";
import { toPostSummary, toTrend } from "./mappers";
import { metricLabel, metricSeries, platformName } from "./metrics";
import { formatName, vsUsual } from "../agents/refs";

const humanize = (format: string | null) => (format ? formatName(format) : "Postare");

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
    keys.filter(isAccountLevel).map((k) =>
      metricSeries({ artistId, platform: k.platform as Platform, metric: k.metric, subject: k.subject, label: metricLabel(k.platform as Platform, k.metric, k.subject) }),
    ),
  );
  // Per-track streams belong to Best songs; Growth keeps account-level lines only.
  return series.filter((s): s is Series => s !== null);
}

const isAccountLevel = (k: { metric: string; subject: string | null }) => !(k.metric === "streams" && k.subject);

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
      .where(
        and(
          // Only the latest snapshots (the daily job runs every morning).
          gte(trends.capturedAt, new Date(Date.now() - 3 * 86_400_000)),
          or(eq(trends.genre, artist.genre), isNull(trends.genre), eq(trends.kind, "breakout_artist")),
        ),
      )
      .orderBy(desc(trends.capturedAt)),
  ]);
  const [persona, prefs] = await Promise.all([
    latestPersona(artistId),
    db.select({ kind: preferences.kind, value: preferences.value }).from(preferences).where(eq(preferences.artistId, artistId)),
  ]);
  // Newest snapshot per trend, filtered through the rider ("fits because…" or dropped).
  const seen = new Set<string>();
  const fitted = trendRows
    .filter((t) => {
      const key = `${t.kind}|${t.platform}|${t.name.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((t) => ({ t, fits: trendFit(t, persona?.sheet ?? null, prefs, artist.genre) }))
    .filter((x): x is { t: (typeof trendRows)[number]; fits: string } => x.fits !== null)
    // A real artist never sees simulated trends next to their own numbers; demo artists do (labelled).
    .filter((x) => artist.isDemo || x.t.source !== "demo")
    .sort((a, b) => (b.t.growth ?? 0) - (a.t.growth ?? 0));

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
        why: `${humanize(p.format)}: ${vsUsual(multiple)} pe ${platformName(p.platform)}.`,
      };
    });

  return {
    // When the numbers were read (latest snapshot), not when the insights row was written.
    updatedAt: ((await latestSnapshotAt(artistId)) ?? insights?.createdAt ?? new Date()).toISOString(),
    growth,
    goalProgress: goals[0] ?? null,
    whatWorked,
    consistency,
    breakouts: fitted.filter((x) => x.t.kind === "breakout_artist" && x.t.name !== artist.name).slice(0, 5).map((x) => toTrend(x.t)),
    trends: fitted
      .filter((x) => x.t.kind !== "breakout_artist")
      .slice(0, 5)
      .map((x) => ({ trend: toTrend(x.t), fitsBecause: x.fits })),
    recommendations: insights?.recommendations ?? [],
    topSongs: await topSongsFor(artistId),
  };
}

async function latestSnapshotAt(artistId: string): Promise<Date | null> {
  const [row] = await db
    .select({ at: metricSnapshots.capturedAt })
    .from(metricSnapshots)
    .where(eq(metricSnapshots.artistId, artistId))
    .orderBy(desc(metricSnapshots.capturedAt))
    .limit(1);
  return row?.at ?? null;
}

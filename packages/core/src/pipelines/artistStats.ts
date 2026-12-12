/** Builds the numbers agents receive (computed in code, never by the LLM). */
import { desc, eq } from "drizzle-orm";
import type { ArtistStats } from "../agents/types";
import type { Platform } from "../contracts";
import { platformName } from "../services/metrics";
import { db } from "../db/client";
import { artists, metricSnapshots, posts, socialAccounts } from "../db/schema";
import { bestSlots, multiplesVsMedian, postsPerWeek, statsByFormat } from "../rules/stats";

/** A platform with no post in the window still shows its latest posts (up to this many), e.g. a YouTube channel that uploads a few times a year. */
const OLDER_PER_QUIET_PLATFORM = 10;

const KNOWN_GAPS: { platform: string; what: string }[] = [
  { platform: "instagram", what: "Acoperirea și salvările pe Instagram" },
  { platform: "tiktok", what: "Timpul de vizionare pe TikTok" },
  { platform: "spotify", what: "Stream-uri Spotify pe fiecare piesă" },
];

export async function buildArtistStats(artistId: string, days = 90): Promise<ArtistStats> {
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) throw new Error(`artist ${artistId} not found`);
  const since = new Date(Date.now() - days * 86_400_000);
  const [allRows, metricRows, accounts] = await Promise.all([
    db.select().from(posts).where(eq(posts.artistId, artistId)).orderBy(desc(posts.postedAt)).limit(500),
    db.select().from(metricSnapshots).where(eq(metricSnapshots.artistId, artistId)).orderBy(desc(metricSnapshots.capturedAt)),
    db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId)),
  ]);
  // Posts in the window, plus the latest posts of any platform that has none in it
  // (otherwise 3 YouTube videos from the summer would show up as "YouTube posts missing").
  const recent = allRows.filter((p) => p.postedAt >= since);
  const recentPlatforms = new Set(recent.map((p) => p.platform));
  const olderByPlatform = new Map<string, typeof allRows>();
  for (const p of allRows) {
    if (recentPlatforms.has(p.platform) || p.postedAt >= since) continue;
    const list = olderByPlatform.get(p.platform) ?? [];
    if (list.length < OLDER_PER_QUIET_PLATFORM) olderByPlatform.set(p.platform, [...list, p]);
  }
  const rows = [...recent, ...[...olderByPlatform.values()].flat()].sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  const forStats = rows.map((p) => ({ id: p.id, format: p.format, platform: p.platform, views: p.views, postedAt: p.postedAt }));
  const multiples = multiplesVsMedian(forStats);

  // Latest value per (platform, metric, subject), with the 7-day change.
  const latest = new Map<string, ArtistStats["metrics"][number]>();
  for (const m of metricRows) {
    const key = `${m.platform}|${m.metric}|${m.subject ?? ""}`;
    if (latest.has(key)) continue;
    const weekAgo = metricRows.find(
      (x) => `${x.platform}|${x.metric}|${x.subject ?? ""}` === key && x.capturedAt.getTime() <= m.capturedAt.getTime() - 6.5 * 86_400_000,
    );
    latest.set(key, {
      platform: m.platform,
      metric: m.metric,
      subject: m.subject,
      value: m.value,
      delta7d: weekAgo && weekAgo.value > 0 ? (m.value - weekAgo.value) / weekAgo.value : null,
      source: m.source,
      capturedAt: m.capturedAt.toISOString(),
    });
  }

  const platformsWithPosts = new Set(rows.map((r) => r.platform));
  const missing = [
    ...accounts.filter((a) => a.platform !== "spotify" && !platformsWithPosts.has(a.platform)).map((a) => `Postările de pe ${platformName(a.platform as Platform)}`),
    ...KNOWN_GAPS.filter((g) => accounts.some((a) => a.platform === g.platform)).map((g) => g.what),
  ];
  if (!rows.length) missing.unshift("Postările tale");

  return {
    artist: { id: artist.id, name: artist.name, genre: artist.genre, city: artist.city, isDemo: artist.isDemo, demoKey: artist.demoKey },
    posts: rows.map((p) => ({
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
      multiple: multiples.has(p.id) ? Number(multiples.get(p.id)!.toFixed(2)) : null,
      source: p.source,
      capturedAt: p.capturedAt.toISOString(),
    })),
    formats: statsByFormat(forStats),
    // Cadence is about now: only posts inside the window count.
    postsPerWeek: Number(postsPerWeek(forStats.filter((p) => p.postedAt >= since)).toFixed(2)),
    bestSlots: bestSlots(forStats, artist.timezone),
    metrics: [...latest.values()],
    missing,
  };
}

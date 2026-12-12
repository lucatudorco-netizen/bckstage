/**
 * Pulls posts + metrics from the sources (live or demo) into `posts` and
 * `metric_snapshots`. Used by persona.build, scrape.artist and analytics.daily.
 */
import { eq, sql } from "drizzle-orm";
import type { Platform } from "../contracts";
import { db } from "../db/client";
import { artists, metricSnapshots, posts, socialAccounts, spotifyTracks } from "../db/schema";
import { getListenersSource, getPostingProvider, getSocialSources } from "../integrations";
import type { ArtistRef, NormalizedMetric, NormalizedPost, SpotifyTrack } from "../integrations/types";
import { classifyArtistPosts } from "./classifyFormats";

export async function artistRef(artistId: string): Promise<ArtistRef> {
  const [a] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!a) throw new Error(`artist ${artistId} not found`);
  return { artistId: a.id, demoKey: a.demoKey, handles: a.handles, spotifyArtistId: a.spotifyArtistId, providerProfileId: a.providerProfileId };
}

export async function savePosts(artistId: string, rows: NormalizedPost[]) {
  for (const p of rows) {
    await db
      .insert(posts)
      .values({ artistId, ...p, caption: p.caption ?? "" })
      .onConflictDoUpdate({
        target: [posts.artistId, posts.platform, posts.externalId],
        set: {
          views: p.views,
          likes: p.likes,
          comments: p.comments,
          shares: p.shares,
          durationSec: sql`coalesce(excluded.duration_sec, ${posts.durationSec})`,
          // A format we already have (classified or seeded) is kept.
          format: sql`coalesce(${posts.format}, excluded.format)`,
          caption: sql`coalesce(nullif(excluded.caption, ''), ${posts.caption})`,
          source: p.source,
          capturedAt: p.capturedAt,
        },
      });
  }
}

/** Spotify top tracks: play counts as `streams` snapshots (subject = title), cover and link per track. */
export async function saveSpotifyTracks(artistId: string, tracks: SpotifyTrack[]) {
  if (!tracks.length) return;
  await saveMetrics(
    artistId,
    tracks.map((t) => ({ platform: "spotify" as const, metric: "streams", subject: t.title, value: t.playCount, source: "spotify_scrape" as const, capturedAt: t.capturedAt })),
  );
  for (const t of tracks) {
    await db
      .insert(spotifyTracks)
      .values({ artistId, trackId: t.trackId, title: t.title, url: t.url, coverUrl: t.coverUrl, rank: t.rank })
      .onConflictDoUpdate({
        target: [spotifyTracks.artistId, spotifyTracks.trackId],
        set: { title: t.title, url: t.url, coverUrl: t.coverUrl, rank: t.rank, updatedAt: new Date() },
      });
  }
}

/** One snapshot per artist/platform/metric/subject/day: a rerun the same day updates it. */
export async function saveMetrics(artistId: string, rows: NormalizedMetric[]) {
  if (!rows.length) return;
  await db
    .insert(metricSnapshots)
    .values(rows.map((m) => ({ artistId, ...m })))
    .onConflictDoUpdate({
      target: [metricSnapshots.artistId, metricSnapshots.platform, metricSnapshots.metric, metricSnapshots.subject, metricSnapshots.day],
      set: { value: sql`excluded.value`, source: sql`excluded.source`, capturedAt: sql`excluded.captured_at` },
    });
}

/** Reads every platform the artist has, from the best available source. Returns what was saved. */
/** `daily` = the cron (Apify allowed); interactive flows (onboarding) use the fast sources only. */
export async function ingestArtist(artistId: string, opts: { limit?: number; daily?: boolean } = {}) {
  const ref = await artistRef(artistId);
  const platforms = (Object.keys(ref.handles) as Platform[]).filter((p) => p !== "spotify");
  let postCount = 0;
  let metricCount = 0;
  const failures: string[] = [];

  // Spotify monthly listeners run alongside the social reads (Apify, ~6 s).
  const listenersSource = getListenersSource({ daily: opts.daily });
  const listenersRun = listenersSource
    .monthlyListeners(ref)
    .then((m) => ({ ok: true as const, m }))
    .catch((err: unknown) => ({ ok: false as const, err }));

  // Connected accounts first: the posting provider sees stats for posts made outside it too.
  // Only for platforms where the connected account IS the account we read: a publish-only
  // account (e.g. our demo test account) must never feed the artist's numbers.
  const readViaProvider = await providerReadPlatforms(artistId);
  if (ref.providerProfileId && !ref.demoKey && readViaProvider.size) {
    try {
      const provider = getPostingProvider();
      const [allP, allM] = await Promise.all([provider.postStats(ref), provider.accountStats(ref)]);
      const p = allP.filter((x) => readViaProvider.has(x.platform));
      const m = allM.filter((x) => readViaProvider.has(x.platform));
      await savePosts(artistId, p);
      await saveMetrics(artistId, m);
      postCount += p.length;
      metricCount += m.length;
    } catch (err) {
      failures.push(`provider: ${(err as Error).message}`);
    }
  }

  for (const platform of platforms) {
    const source = getSocialSources({ daily: opts.daily }).find((s) => s.platforms.includes(platform));
    if (!source) continue;
    try {
      const [p, m] = await Promise.all([source.fetchPosts(ref, platform, { limit: opts.limit ?? 30 }), source.fetchMetrics(ref, platform)]);
      await savePosts(artistId, p);
      await saveMetrics(artistId, m);
      postCount += p.length;
      metricCount += m.length;
    } catch (err) {
      failures.push(`${platform}: ${(err as Error).message}`);
    }
  }

  const listeners = await listenersRun;
  if (listeners.ok && listeners.m) {
    await saveMetrics(artistId, [listeners.m]);
    metricCount += 1;
  } else if (!listeners.ok) {
    failures.push(`spotify: ${(listeners.err as Error).message}`);
  }
  // Top tracks come from the same Spotify run: play counts as snapshots, cover and link in spotify_tracks.
  if (listeners.ok && listenersSource.topTracks) {
    try {
      const tracks = await listenersSource.topTracks(ref);
      await saveSpotifyTracks(artistId, tracks);
      metricCount += tracks.length;
    } catch (err) {
      failures.push(`spotify tracks: ${(err as Error).message}`);
    }
  }

  // New posts get a format (keywords, or one batched Claude call for live artists).
  try {
    await classifyArtistPosts(artistId);
  } catch (err) {
    failures.push(`classify: ${(err as Error).message}`);
  }

  if (failures.length) console.warn(`[ingest] ${artistId}: ${failures.join("; ")}`);
  return { postCount, metricCount, failures };
}

/** Same handle, ignoring "@" and case. */
const sameHandle = (a: string | null, b: string | null) => !!a && !!b && a.trim().replace(/^@/, "").toLowerCase() === b.trim().replace(/^@/, "").toLowerCase();

/**
 * Platforms whose provider-connected account is also the account we read. A row with a
 * `publish_handle` different from its read `handle` is publish-only.
 */
async function providerReadPlatforms(artistId: string): Promise<Set<Platform>> {
  const rows = await db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId));
  return new Set(
    rows
      .filter((r) => r.connection === "provider" && r.providerAccountId && (!r.publishHandle || !r.handle || sameHandle(r.handle, r.publishHandle)))
      .map((r) => r.platform),
  );
}

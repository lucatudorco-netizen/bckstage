/**
 * Pulls posts + metrics from the sources (live or demo) into `posts` and
 * `metric_snapshots`. Used by persona.build, scrape.artist and analytics.daily.
 */
import { eq, sql } from "drizzle-orm";
import type { Platform } from "../contracts";
import { db } from "../db/client";
import { artists, metricSnapshots, posts } from "../db/schema";
import { getListenersSource, getPostingProvider, getSocialSources } from "../integrations";
import type { ArtistRef, NormalizedMetric, NormalizedPost } from "../integrations/types";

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
        target: [posts.platform, posts.externalId],
        set: {
          views: p.views,
          likes: p.likes,
          comments: p.comments,
          shares: p.shares,
          caption: sql`coalesce(nullif(excluded.caption, ''), ${posts.caption})`,
          source: p.source,
          capturedAt: p.capturedAt,
        },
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

  // Connected accounts first: the posting provider sees stats for posts made outside it too.
  if (ref.providerProfileId && !ref.demoKey) {
    try {
      const provider = getPostingProvider();
      const [p, m] = await Promise.all([provider.postStats(ref), provider.accountStats(ref)]);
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

  try {
    const listeners = await getListenersSource({ daily: opts.daily }).monthlyListeners(ref);
    if (listeners) {
      await saveMetrics(artistId, [listeners]);
      metricCount += 1;
    }
  } catch (err) {
    failures.push(`spotify: ${(err as Error).message}`);
  }

  if (failures.length) console.warn(`[ingest] ${artistId}: ${failures.join("; ")}`);
  return { postCount, metricCount, failures };
}

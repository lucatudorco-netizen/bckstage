/**
 * "Best songs" (plan/16 B2): the artist's songs by streams, from per-track
 * snapshots (spotify `streams` / `song_streams` with a track as subject).
 * Every number keeps its source and date; no snapshots → no list.
 */
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import type { Analytics } from "../contracts";
import { db } from "../db/client";
import { metricSnapshots, releases, spotifyTracks } from "../db/schema";

type TopSong = NonNullable<Analytics["topSongs"]>[number];
const DAY = 86_400_000;

export async function topSongsFor(artistId: string, limit = 5): Promise<TopSong[]> {
  const rows = await db
    .select()
    .from(metricSnapshots)
    .where(
      and(
        eq(metricSnapshots.artistId, artistId),
        eq(metricSnapshots.platform, "spotify"),
        inArray(metricSnapshots.metric, ["streams", "song_streams"]),
        isNotNull(metricSnapshots.subject),
      ),
    )
    .orderBy(desc(metricSnapshots.capturedAt));
  const rels = await db.select().from(releases).where(eq(releases.artistId, artistId));
  const tracks = await db.select().from(spotifyTracks).where(eq(spotifyTracks.artistId, artistId));

  const bySong = new Map<string, (typeof rows)[number][]>();
  for (const r of rows) bySong.set(r.subject!, [...(bySong.get(r.subject!) ?? []), r]);

  const songs: TopSong[] = [];
  for (const [title, points] of bySong) {
    const latest = points[0]!;
    const weekAgo = points.find((p) => latest.capturedAt.getTime() - p.capturedAt.getTime() >= 6.5 * DAY);
    const rel = rels.find((r) => r.title.toLowerCase() === title.toLowerCase());
    const track = tracks.find((t) => t.title.toLowerCase() === title.toLowerCase());
    songs.push({
      title,
      releaseTitle: rel?.title ?? null,
      coverUrl: rel?.coverMediaId ? `/api/media/${rel.coverMediaId}/file` : (track?.coverUrl ?? null),
      metric: "streams",
      value: latest.value,
      delta7d: weekAgo && weekAgo.value > 0 ? Number(((latest.value - weekAgo.value) / weekAgo.value).toFixed(4)) : null,
      platform: "spotify",
      url: track?.url ?? null,
      source: latest.source,
      capturedAt: latest.capturedAt.toISOString(),
    });
  }
  return songs.sort((a, b) => b.value - a.value).slice(0, limit);
}

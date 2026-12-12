/**
 * Gives every unclassified post of an artist a format (studio_snippet, music_video…),
 * so stats per format, content pillars, the critic and the planner work on live data.
 * Runs at the end of every ingest (persona.build, scrape.artist, analytics.daily);
 * only posts with format NULL are touched, so it costs nothing once they're tagged.
 *
 * Live (Claude, one batched call) for real artists when anthropic is live; keyword
 * rules otherwise, and as the fallback when the call fails.
 */
import { and, desc, eq, isNull } from "drizzle-orm";
import { isLive } from "../config";
import { AgentError } from "../agents/client";
import { classifyFormatsLive, type ClassifyPost } from "../agents/classifier";
import { db } from "../db/client";
import { artists, posts } from "../db/schema";
import { classifyPostFormat, type PostFormat } from "../rules/postFormat";

const BATCH = 60;

export async function classifyArtistPosts(artistId: string): Promise<{ classified: number; via: "claude" | "keywords" | "none" }> {
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) return { classified: 0, via: "none" };
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.artistId, artistId), isNull(posts.format)))
    .orderBy(desc(posts.postedAt))
    .limit(BATCH * 3);
  if (!rows.length) return { classified: 0, via: "none" };

  const items: ClassifyPost[] = rows.map((p) => ({
    id: p.id,
    platform: p.platform,
    caption: p.caption,
    sound: p.sound,
    durationSec: p.durationSec,
    handle: artist.handles[p.platform] ?? null,
  }));

  let formats = new Map<string, PostFormat>(items.map((p) => [p.id, classifyPostFormat(p)]));
  let via: "claude" | "keywords" = "keywords";
  // Demo artists never spend credits; their fixture posts already carry formats.
  if (isLive("anthropic") && !artist.demoKey) {
    try {
      const merged = new Map(formats);
      for (let i = 0; i < items.length; i += BATCH) {
        const res = await classifyFormatsLive({ artistId }, items.slice(i, i + BATCH));
        for (const [id, f] of res) merged.set(id, f);
      }
      formats = merged;
      via = "claude";
    } catch (err) {
      const detail = err instanceof AgentError ? `${err.code}: ${err.detail ?? ""}` : (err as Error).message;
      console.warn(`[classify] ${artistId}: falling back to keywords (${detail.slice(0, 200)})`);
    }
  }

  for (const [id, format] of formats) {
    await db.update(posts).set({ format }).where(eq(posts.id, id));
  }
  return { classified: formats.size, via };
}

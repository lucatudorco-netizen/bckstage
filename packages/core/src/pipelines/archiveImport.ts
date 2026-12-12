/**
 * archive.import (Content refresh): lists the artist's existing videos from the
 * posts we already read from their connected accounts (no extra API calls), then
 * gets a local copy of each.
 *
 * Local copies:
 * - demo artists: short placeholder videos rendered with ffmpeg, so the flow works with zero keys;
 * - real artists: downloading from YouTube/TikTok/Instagram is not available (platform terms), so
 *   items stay "listed" and the artist uploads the files they want to reuse (POST /api/media, kind=archive).
 */
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "../db/client";
import { archiveItems, artists, media, posts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { prepareUpload } from "../services/media";
import { probe } from "../video";
import { FFMPEG, run } from "../video/run";

const VIDEO_PLATFORMS = ["youtube", "tiktok", "instagram"] as const;
const MAX_ITEMS = 8;
const DEMO_CLIPS = 4;

const firstLine = (caption: string, fallback: string) => {
  const line = caption.split("\n")[0]!.trim();
  return line ? (line.length > 70 ? `${line.slice(0, 67)}…` : line) : fallback;
};

/** A 40 s 720p placeholder with moving test pattern and a pulsing tone, so shorts have "energy" to find. */
async function renderPlaceholder(out: string, i: number) {
  const hue = (i * 70) % 360;
  const freq = 220 + i * 55;
  await run(FFMPEG, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "lavfi", "-i", `testsrc2=size=1280x720:rate=30:duration=40,hue=h=${hue}`,
    "-f", "lavfi", "-i", `sine=frequency=${freq}:duration=40`,
    "-filter_complex", `[1:a]volume='0.2+0.8*abs(sin(PI*t/${6 + i}))':eval=frame[a]`,
    "-map", "0:v", "-map", "[a]",
    "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
    out,
  ], { timeoutMs: 120_000 });
}

export async function archiveImport(job: JobRun) {
  const artistId = job.input<{ artistId?: string }>().artistId ?? job.row.artistId;
  if (!artistId) throw new JobFailure("no_artist", "No artist for this job.");
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) throw new JobFailure("no_artist", "We couldn't find this artist.");

  // 1. List: the artist's most viewed videos we already have (from connected accounts / demo data).
  const listed = await job.step("list", async () => {
    const rows = await db
      .select()
      .from(posts)
      .where(and(eq(posts.artistId, artistId), inArray(posts.platform, [...VIDEO_PLATFORMS]), isNotNull(posts.url)))
      .orderBy(desc(posts.views))
      .limit(MAX_ITEMS);
    for (const p of rows) {
      await db
        .insert(archiveItems)
        .values({
          artistId,
          source: p.platform as (typeof VIDEO_PLATFORMS)[number],
          externalId: p.externalId,
          title: firstLine(p.caption, `${p.platform} video`),
          url: p.url,
          thumbUrl: p.coverUrl,
          views: p.views,
          viewsSource: p.views != null ? p.source : null,
          publishedAt: p.postedAt,
          capturedAt: p.capturedAt,
        })
        .onConflictDoUpdate({
          target: [archiveItems.artistId, archiveItems.source, archiveItems.externalId],
          set: { views: p.views, viewsSource: p.views != null ? p.source : null, capturedAt: p.capturedAt, thumbUrl: p.coverUrl },
        });
    }
    return rows.length;
  });
  await job.setLabel("list", listed ? `Found ${listed} videos on your accounts` : "No videos found on your accounts yet");

  // 2. Local copies.
  const pending = await db
    .select()
    .from(archiveItems)
    .where(and(eq(archiveItems.artistId, artistId), inArray(archiveItems.status, ["listed", "failed"])))
    .orderBy(desc(archiveItems.views));
  const isDemo = Boolean(artist.demoKey);
  const targets = isDemo ? pending.slice(0, DEMO_CLIPS) : [];

  let ready = 0;
  await job.step("download", async () => {
    for (const [i, item] of targets.entries()) {
      await db.update(archiveItems).set({ status: "downloading" }).where(eq(archiveItems.id, item.id));
      try {
        const out = await prepareUpload(artistId, "video/mp4");
        await renderPlaceholder(out.abs, i);
        const meta = await probe(out.abs);
        await db.insert(media).values({ id: out.id, artistId, kind: "archive", path: out.rel, mime: "video/mp4", durationSec: meta.durationSec, width: meta.width, height: meta.height });
        await db.update(archiveItems).set({ status: "ready", mediaId: out.id, durationSec: meta.durationSec }).where(eq(archiveItems.id, item.id));
        ready++;
      } catch (err) {
        console.warn(`[archive.import] ${item.id}: ${(err as Error).message}`);
        await db.update(archiveItems).set({ status: "failed" }).where(eq(archiveItems.id, item.id));
      }
    }
  });
  if (!isDemo && pending.length) {
    await job.setLabel("download", "Listed. Upload the videos you want to reuse: downloading from the platforms isn't available yet");
  }
  await job.step("done", async () => undefined);
  await job.done({ listed, ready });
}

/**
 * archive.import (Content refresh): lists the artist's existing videos from the
 * posts we already read from their connected accounts (no extra API calls), then
 * gets a local copy of each.
 *
 * Local copies:
 * - demo artists: short placeholder videos rendered with ffmpeg, so the flow works with zero keys;
 * - real artists: their own public videos are downloaded with yt-dlp (720p mp4, YouTube first).
 *   Every item ends "ready" or "failed" with a reason (never stuck in "listed"/"downloading");
 *   the artist can always upload files instead (POST /api/media, kind=archive).
 */
import { stat } from "node:fs/promises";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "../db/client";
import { archiveItems, artists, media, posts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { prepareUpload } from "../services/media";
import { probe } from "../video";
import { FFMPEG, run, VideoError } from "../video/run";

const YTDLP = process.env.YTDLP_PATH || "yt-dlp";
/** Real downloads per import (largest first); the rest are marked failed with a reason. */
const MAX_DOWNLOADS = 6;
const SOURCE_ORDER: Record<string, number> = { youtube: 0, tiktok: 1, instagram: 2 };

/** Own public video → local mp4 (≤720p). Throws an Error with an artist-safe message. */
export async function downloadVideo(url: string, out: string) {
  try {
    await run(
      YTDLP,
      [
        "--no-playlist", "--no-progress", "--quiet", "--no-warnings",
        "--max-filesize", "400M",
        "-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b",
        "--merge-output-format", "mp4",
        // YouTube's player challenges need a JS runtime; Node is already in the image.
        ...(process.env.YTDLP_JS_RUNTIME === "none" ? [] : ["--js-runtimes", process.env.YTDLP_JS_RUNTIME || "node"]),
        // Only an explicit path: yt-dlp reads a bare name as a relative path.
        ...(process.env.FFMPEG_PATH ? ["--ffmpeg-location", process.env.FFMPEG_PATH] : []),
        "-o", out,
        url,
      ],
      { timeoutMs: 6 * 60_000, collectStdout: false },
    );
  } catch (err) {
    if (err instanceof VideoError && err.code === "binary_missing") throw new Error("Downloading isn't set up on the server yet. Upload the file instead.");
    if (err instanceof VideoError && err.code === "timeout") throw new Error("The download took too long. Upload the file instead.");
    const tail = err instanceof VideoError ? err.stderrTail : "";
    if (/login|sign in|private|cookies/i.test(tail)) throw new Error("This platform needs a login to download it. Upload the file instead.");
    throw new Error("We couldn't download this video. Upload the file instead.");
  }
  // yt-dlp can exit 0 without the merged file (e.g. a merge problem): check it's really there.
  const info = await stat(out).catch(() => null);
  if (!info || info.size < 10_000) throw new Error("We couldn't download this video. Upload the file instead.");
}

const VIDEO_PLATFORMS = ["youtube", "tiktok", "instagram"] as const;
const MAX_ITEMS = 8;
const DEMO_CLIPS = MAX_ITEMS;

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
    .where(and(eq(archiveItems.artistId, artistId), inArray(archiveItems.status, ["listed", "failed", "downloading"])))
    .orderBy(desc(archiveItems.views));
  const isDemo = Boolean(artist.demoKey);
  const ordered = [...pending].sort((a, b) => (SOURCE_ORDER[a.source] ?? 9) - (SOURCE_ORDER[b.source] ?? 9) || (b.views ?? 0) - (a.views ?? 0));
  const limit = isDemo ? DEMO_CLIPS : MAX_DOWNLOADS;
  const targets = ordered.filter((i) => i.url || isDemo).slice(0, limit);
  const skipped = pending.filter((i) => !targets.includes(i));

  let ready = 0;
  await job.step("download", async () => {
    // Items we won't copy this run never stay "listed" forever: say why.
    for (const item of skipped) {
      const reason = isDemo
        ? "Simulated archive: only the top clips get a copy. Upload the file to use this one."
        : item.url
          ? "Only your top videos are copied automatically. Upload the file to use this one."
          : "No link to download this video from. Upload the file instead.";
      await db.update(archiveItems).set({ status: "failed", failureReason: reason }).where(eq(archiveItems.id, item.id));
    }
    for (const [i, item] of targets.entries()) {
      await db.update(archiveItems).set({ status: "downloading", failureReason: null }).where(eq(archiveItems.id, item.id));
      try {
        const out = await prepareUpload(artistId, "video/mp4");
        if (isDemo) await renderPlaceholder(out.abs, i);
        else await downloadVideo(item.url!, out.abs);
        const meta = await probe(out.abs);
        await db.insert(media).values({ id: out.id, artistId, kind: "archive", path: out.rel, mime: "video/mp4", durationSec: meta.durationSec, width: meta.width, height: meta.height });
        await db.update(archiveItems).set({ status: "ready", mediaId: out.id, durationSec: meta.durationSec }).where(eq(archiveItems.id, item.id));
        ready++;
      } catch (err) {
        console.warn(`[archive.import] ${item.id}: ${(err as Error).message}`);
        const reason = err instanceof Error && !(err instanceof VideoError) ? err.message : "We couldn't save a copy of this video. Upload the file instead.";
        await db.update(archiveItems).set({ status: "failed", failureReason: reason }).where(eq(archiveItems.id, item.id));
      }
    }
  });
  if (targets.length) await job.setLabel("download", `Saved ${ready} of ${targets.length} videos to your archive`);
  await job.step("done", async () => undefined);
  await job.done({ listed, ready });
}

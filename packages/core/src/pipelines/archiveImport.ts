import { stat } from "node:fs/promises";
import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { db } from "../db/client";
import { archiveItems, artists, media, posts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { ensureThumb, prepareUpload } from "../services/media";
import { understandMedia } from "./mediaUnderstand";
import { probe } from "../video";
import { FFMPEG, run, VideoError } from "../video/run";

const YTDLP = process.env.YTDLP_PATH || "yt-dlp";
const MAX_DOWNLOADS = 12;
const SOURCE_ORDER: Record<string, number> = { youtube: 0, tiktok: 1, instagram: 2 };

export async function downloadVideo(url: string, out: string) {
  try {
    await run(
      YTDLP,
      [
        "--no-playlist", "--no-progress", "--quiet", "--no-warnings",
        "--max-filesize", "400M",
        "-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b",
        "--merge-output-format", "mp4",
        ...(process.env.YTDLP_JS_RUNTIME === "none" ? [] : ["--js-runtimes", process.env.YTDLP_JS_RUNTIME || "node"]),
        ...(process.env.FFMPEG_PATH ? ["--ffmpeg-location", process.env.FFMPEG_PATH] : []),
        "-o", out,
        url,
      ],
      { timeoutMs: 6 * 60_000, collectStdout: false },
    );
  } catch (err) {
    if (err instanceof VideoError && err.code === "binary_missing") throw new Error("Descărcarea nu merge încă pe server. Încarcă fișierul.");
    if (err instanceof VideoError && err.code === "timeout") throw new Error("Descărcarea a durat prea mult. Încarcă fișierul.");
    const tail = err instanceof VideoError ? err.stderrTail : "";
    if (/login|sign in|private|cookies/i.test(tail)) throw new Error("Platforma cere login ca să-l descarc. Încarcă fișierul.");
    throw new Error("N-am putut descărca video-ul. Încarcă fișierul.");
  }
  const info = await stat(out).catch(() => null);
  if (!info || info.size < 10_000) throw new Error("N-am putut descărca video-ul. Încarcă fișierul.");
}

const VIDEO_PLATFORMS = ["youtube", "tiktok", "instagram"] as const;
const MAX_ITEMS = 18;
const PER_PLATFORM_ITEMS = 6;
/** Formats worth having in the gallery for the editor and shorts: the songs, the stage, the voice. */
const GALLERY_FORMATS: Record<string, number> = { music_video: 0, concert: 1, acoustic: 2, release_promo: 3, lyric: 4, storytime: 5, bts: 6 };
const DEMO_CLIPS = MAX_ITEMS;

const firstLine = (caption: string, fallback: string) => {
  const line = caption.split("\n")[0]!.trim();
  return line ? (line.length > 70 ? `${line.slice(0, 67)}…` : line) : fallback;
};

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
  if (!artistId) throw new JobFailure("no_artist", "Lipsește artistul pentru acțiunea asta.");
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) throw new JobFailure("no_artist", "N-am găsit artistul.");

  const listed = await job.step("list", async () => {
    const all = await db
      .select()
      .from(posts)
      .where(and(eq(posts.artistId, artistId), inArray(posts.platform, [...VIDEO_PLATFORMS]), isNotNull(posts.url)))
      .orderBy(desc(posts.views));
    const rank = (p: (typeof all)[number]) => GALLERY_FORMATS[p.format ?? ""] ?? 9;
    const rows = VIDEO_PLATFORMS.flatMap((platform) =>
      all
        .filter((p) => p.platform === platform && (platform !== "instagram" || p.durationSec != null || rank(p) < 9))
        .sort((a, b) => rank(a) - rank(b) || (b.views ?? 0) - (a.views ?? 0))
        .slice(0, PER_PLATFORM_ITEMS),
    ).slice(0, MAX_ITEMS);
    for (const p of rows) {
      await db
        .insert(archiveItems)
        .values({
          artistId,
          source: p.platform as (typeof VIDEO_PLATFORMS)[number],
          externalId: p.externalId,
          title: firstLine(p.caption, `Video ${p.platform}`),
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
  await job.setLabel("list", listed ? `Am găsit ${listed} video-uri pe conturile tale` : "Încă n-am găsit video-uri pe conturile tale");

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
    for (const item of skipped) {
      const reason = isDemo
        ? "Arhivă simulată: doar clipurile de top au o copie. Încarcă fișierul ca să-l folosești."
        : item.url
          ? "Doar video-urile tale de top se copiază automat. Încarcă fișierul ca să-l folosești."
          : "N-am link de unde să descarc video-ul. Încarcă fișierul.";
      await db.update(archiveItems).set({ status: "failed", failureReason: reason }).where(eq(archiveItems.id, item.id));
    }
    for (const [i, item] of targets.entries()) {
      await db.update(archiveItems).set({ status: "downloading", failureReason: null }).where(eq(archiveItems.id, item.id));
      try {
        const out = await prepareUpload(artistId, "video/mp4");
        if (isDemo) await renderPlaceholder(out.abs, i);
        else await downloadVideo(item.url!, out.abs);
        const meta = await probe(out.abs);
        const [post] = item.externalId && item.source !== "upload"
          ? await db.select({ id: posts.id }).from(posts).where(and(eq(posts.artistId, artistId), eq(posts.platform, item.source), eq(posts.externalId, item.externalId)))
          : [];
        const [saved] = await db
          .insert(media)
          .values({ id: out.id, artistId, kind: "archive", path: out.rel, mime: "video/mp4", durationSec: meta.durationSec, width: meta.width, height: meta.height, title: item.title, sourcePlatform: item.source, postId: post?.id ?? null })
          .returning();
        await ensureThumb(saved!).catch(() => null);
        await db.update(archiveItems).set({ status: "ready", mediaId: out.id, durationSec: meta.durationSec }).where(eq(archiveItems.id, item.id));
        ready++;
      } catch (err) {
        console.warn(`[archive.import] ${item.id}: ${(err as Error).message}`);
        const reason = err instanceof Error && !(err instanceof VideoError) ? err.message : "N-am putut salva o copie a video-ului. Încarcă fișierul.";
        await db.update(archiveItems).set({ status: "failed", failureReason: reason }).where(eq(archiveItems.id, item.id));
      }
    }
  });
  if (targets.length) await job.setLabel("download", `Am salvat ${ready} din ${targets.length} video-uri în arhivă`);
  // Read what each new clip is (title, label, video card) so the gallery can name it.
  const fresh = await db.select({ id: media.id }).from(media).where(and(eq(media.artistId, artistId), eq(media.kind, "archive"), isNull(media.videoCard)));
  for (const m of fresh) await understandMedia(artistId, m.id).catch(() => false);
  await job.step("done", async () => undefined);
  await job.done({ listed, ready });
}

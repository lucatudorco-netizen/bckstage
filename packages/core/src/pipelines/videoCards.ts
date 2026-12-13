import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { isLive } from "../config";
import { readVideo } from "../agents/videoCard";
import { db } from "../db/client";
import { artists, posts } from "../db/schema";
import { tiktokTranscript, vttToText } from "../integrations/scrapecreators";
import { extractFrames } from "../video";
import { run } from "../video/run";

const YTDLP = process.env.YTDLP_PATH || "yt-dlp";
const VIDEO_PLATFORMS = new Set(["tiktok", "instagram", "youtube"]);
const PER_PLATFORM = { top: 4, bottom: 2, recent: 2 };
const CONCURRENCY = 4;
const FRAMES = 6;

type Row = typeof posts.$inferSelect;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  if (!s.length) return 0;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Which posts to read: per platform the best, the weakest and the newest, so the contrast is visible. */
export function pickPosts(rows: Row[], max: number): { row: Row; multiple: number | null }[] {
  const picked = new Map<string, { row: Row; multiple: number | null }>();
  const byPlatform = new Map<string, Row[]>();
  for (const r of rows) if (r.url && VIDEO_PLATFORMS.has(r.platform)) byPlatform.set(r.platform, [...(byPlatform.get(r.platform) ?? []), r]);
  const cutoff = Date.now() - 3 * 86_400_000;
  for (const list of byPlatform.values()) {
    const withViews = list.filter((r) => r.views != null);
    const med = median(withViews.map((r) => r.views!)) || null;
    const mult = (r: Row) => (med && r.views != null ? r.views / med : null);
    const add = (r: Row) => !picked.has(r.id) && picked.set(r.id, { row: r, multiple: mult(r) });
    const byViews = [...withViews].sort((a, b) => b.views! - a.views!);
    byViews.slice(0, PER_PLATFORM.top).forEach(add);
    byViews.filter((r) => r.postedAt.getTime() < cutoff).slice(-PER_PLATFORM.bottom).forEach(add);
    [...list].sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime()).slice(0, PER_PLATFORM.recent).forEach(add);
  }
  return [...picked.values()].slice(0, max);
}

async function download(url: string, dir: string, platform: string): Promise<{ video: string | null; subs: string | null }> {
  await run(
    YTDLP,
    [
      "--no-playlist", "--no-progress", "--quiet", "--no-warnings",
      "--max-filesize", "200M",
      "-f", "b[height<=720][ext=mp4]/bv*[height<=720]+ba/b",
      "--merge-output-format", "mp4",
      "--download-sections", "*0-90",
      ...(platform === "youtube" ? ["--write-auto-subs", "--write-subs", "--sub-langs", "ro.*,en.*", "--sub-format", "vtt"] : []),
      ...(process.env.YTDLP_JS_RUNTIME === "none" ? [] : ["--js-runtimes", process.env.YTDLP_JS_RUNTIME || "node"]),
      ...(process.env.FFMPEG_PATH ? ["--ffmpeg-location", process.env.FFMPEG_PATH] : []),
      "-o", path.join(dir, "video.%(ext)s"),
      url,
    ],
    { timeoutMs: 3 * 60_000, collectStdout: false },
  ).catch(() => {});
  const files = await readdir(dir).catch(() => [] as string[]);
  const video = files.find((f) => /^video\.(mp4|webm|mkv|mov)$/.test(f));
  const subs = files.find((f) => f.endsWith(".vtt"));
  return { video: video ? path.join(dir, video) : null, subs: subs ? path.join(dir, subs) : null };
}

async function coverFallback(coverUrl: string | null, dir: string): Promise<string[]> {
  if (!coverUrl) return [];
  try {
    const res = await fetch(coverUrl, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return [];
    const out = path.join(dir, "cover.jpg");
    await writeFile(out, Buffer.from(await res.arrayBuffer()));
    return [out];
  } catch {
    return [];
  }
}

async function cardFor(artistId: string, row: Row, multiple: number | null): Promise<boolean> {
  const dir = path.join(tmpdir(), "bck-cards", row.id);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  try {
    const [{ video, subs }, transcript] = await Promise.all([
      download(row.url!, dir, row.platform),
      row.platform === "tiktok" && isLive("scrapecreators") ? tiktokTranscript(row.url!).catch(() => null) : Promise.resolve(null),
    ]);
    let framePaths: string[] = [];
    if (video) framePaths = await extractFrames(video, path.join(dir, "frames"), FRAMES, { firstAt: 0.6 }).catch(() => []);
    if (!framePaths.length) framePaths = await coverFallback(row.coverUrl, dir);
    let spoken = transcript;
    if (!spoken && subs) spoken = vttToText(await readFile(subs, "utf8")) || null;
    const read = (frames: string[]) => readVideo(
      { artistId },
      {
        platform: row.platform,
        caption: row.caption,
        sound: row.sound,
        views: row.views,
        multiple: multiple != null ? Number(multiple.toFixed(1)) : null,
        durationSec: row.durationSec,
        postedAt: row.postedAt.toISOString(),
        transcript: spoken,
        framePaths: frames,
      },
    );
    // Some frames are refused by the API (media_processing_failed): retry with fewer, then with none.
    const card = await read(framePaths)
      .catch(() => read(framePaths.slice(0, 3)))
      .catch(() => read([]));
    await db
      .update(posts)
      .set({ videoCard: card, ...(card.confidence !== "low" && framePaths.length ? { format: card.format } : {}) })
      .where(eq(posts.id, row.id));
    return true;
  } catch (err) {
    console.warn(`[videoCards] ${row.id}: ${(err as Error).message.slice(0, 200)}`);
    return false;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Reads a sample of the artist's videos (frames + spoken words) and stores a card per post. */
export async function buildVideoCards(artistId: string, opts: { max?: number } = {}): Promise<{ made: number; failed: number }> {
  if (!isLive("anthropic")) return { made: 0, failed: 0 };
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist || artist.demoKey || artist.isDemo) return { made: 0, failed: 0 };
  const rows = await db.select().from(posts).where(eq(posts.artistId, artistId));
  const todo = pickPosts(rows, opts.max ?? Number(process.env.VIDEO_CARDS_MAX || 20)).filter((p) => !p.row.videoCard);
  let made = 0;
  let failed = 0;
  for (let i = 0; i < todo.length; i += CONCURRENCY) {
    const results = await Promise.all(todo.slice(i, i + CONCURRENCY).map((p) => cardFor(artistId, p.row, p.multiple)));
    for (const ok of results) ok ? made++ : failed++;
  }
  return { made, failed };
}

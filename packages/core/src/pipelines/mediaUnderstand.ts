import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { isLive } from "../config";
import { readMedia } from "../agents/mediaCard";
import { db } from "../db/client";
import { archiveItems, media, posts, spotifyTracks } from "../db/schema";
import { cuesToText, tiktokTranscriptVtt, vttToCues, type Cue } from "../integrations/scrapecreators";
import { ensureThumb, uploadRoot } from "../services/media";
import { extractFrames } from "../video";
import { run } from "../video/run";

const YTDLP = process.env.YTDLP_PATH || "yt-dlp";
const FRAMES = 8;

type PostRow = typeof posts.$inferSelect;

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const tokens = (s: string) => new Set(norm(s).split(" ").filter(Boolean));

/** The artist's post an uploaded file is a copy of, matched by its title (uploads come from her YouTube). */
export function matchPostByTitle(title: string, candidates: PostRow[]): PostRow | null {
  const a = tokens(title);
  if (a.size === 0) return null;
  let best: { row: PostRow; cover: number; jacc: number } | null = null;
  for (const row of candidates) {
    const b = tokens(row.caption.split("\n")[0] ?? "");
    if (!b.size) continue;
    let common = 0;
    for (const t of a) if (b.has(t)) common++;
    const cover = common / a.size;
    const jacc = common / (a.size + b.size - common);
    if (!best || cover > best.cover || (cover === best.cover && jacc > best.jacc)) best = { row, cover, jacc };
  }
  return best && best.cover >= 0.6 ? best.row : null;
}

async function youtubeCues(url: string): Promise<Cue[] | null> {
  const dir = path.join(tmpdir(), "bck-subs", String(Date.now()) + Math.random().toString(36).slice(2));
  await mkdir(dir, { recursive: true });
  try {
    await run(
      YTDLP,
      ["--skip-download", "--no-warnings", "--quiet", "--write-subs", "--write-auto-subs", "--sub-langs", "ro.*,ro", "--sub-format", "vtt", "-o", path.join(dir, "subs.%(ext)s"), url],
      { timeoutMs: 60_000, collectStdout: false },
    ).catch(() => {});
    const file = (await readdir(dir).catch(() => [] as string[])).find((f) => f.endsWith(".vtt"));
    if (!file) return null;
    const cues = vttToCues(await readFile(path.join(dir, file), "utf8"));
    return cues.length ? cues : null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function linkedPost(artistId: string, row: typeof media.$inferSelect): Promise<{ post: PostRow | null; platform: string | null; savedTitle: string | null }> {
  if (row.postId) {
    const [post] = await db.select().from(posts).where(eq(posts.id, row.postId));
    if (post) return { post, platform: post.platform, savedTitle: row.title };
  }
  const [item] = await db.select().from(archiveItems).where(and(eq(archiveItems.artistId, artistId), eq(archiveItems.mediaId, row.id)));
  const savedTitle = item?.title ?? row.title;
  if (item && item.source !== "upload" && item.externalId) {
    const [post] = await db.select().from(posts).where(and(eq(posts.artistId, artistId), eq(posts.platform, item.source), eq(posts.externalId, item.externalId)));
    return { post: post ?? null, platform: item.source, savedTitle };
  }
  if (savedTitle) {
    const yt = await db.select().from(posts).where(and(eq(posts.artistId, artistId), eq(posts.platform, "youtube")));
    const post = matchPostByTitle(savedTitle, yt);
    if (post) return { post, platform: "youtube", savedTitle };
  }
  return { post: null, platform: item?.source ?? row.sourcePlatform ?? "upload", savedTitle };
}

/** The artist's song titles: her Spotify top tracks plus her official YouTube uploads ("Artist - Song"). */
export async function knownSongs(artistId: string): Promise<string[]> {
  const [tracks, yt] = await Promise.all([
    db.select({ title: spotifyTracks.title }).from(spotifyTracks).where(eq(spotifyTracks.artistId, artistId)),
    db.select({ caption: posts.caption }).from(posts).where(and(eq(posts.artistId, artistId), eq(posts.platform, "youtube"))),
  ]);
  const fromYt = yt
    .map((p) => (p.caption.split("\n")[0] ?? "").trim().match(/^(.{2,40}?)\s[-–]\s([^|(\[]{1,40})$/)?.[2]?.trim())
    .filter((t): t is string => !!t && !/\b(live|lansare|stream|teaser|trailer|podcast)\b/i.test(t));
  return [...new Set([...fromYt, ...tracks.map((t) => t.title)])];
}

/** Reads one gallery file (frames + timed words) and stores its title, label, song and video card. */
export async function understandMedia(artistId: string, mediaId: string, opts: { force?: boolean } = {}): Promise<boolean> {
  const [row] = await db.select().from(media).where(and(eq(media.id, mediaId), eq(media.artistId, artistId)));
  if (!row || !row.mime.startsWith("video/")) return false;
  if (row.videoCard && !opts.force) return true;
  await ensureThumb(row).catch(() => null);

  const { post, platform, savedTitle } = await linkedPost(artistId, row);
  let cues = row.transcript ?? null;
  if (!cues?.length && post?.url) {
    if (post.platform === "tiktok" && isLive("scrapecreators")) {
      const vtt = await tiktokTranscriptVtt(post.url).catch(() => null);
      cues = vtt ? vttToCues(vtt) : null;
    } else if (post.platform === "youtube") {
      cues = await youtubeCues(post.url);
    }
  }
  // Keep the link and the words even when the AI step can't run (no key).
  await db
    .update(media)
    .set({ postId: post?.id ?? null, sourcePlatform: platform, title: row.title ?? savedTitle, transcript: cues?.length ? cues : null })
    .where(eq(media.id, row.id));
  if (!isLive("anthropic")) return false;

  const songs = await knownSongs(artistId);
  const dir = path.join(tmpdir(), "bck-media", row.id);
  await rm(dir, { recursive: true, force: true });
  try {
    const frames = await extractFrames(path.join(uploadRoot(), row.path), dir, FRAMES, { firstAt: 0.6 }).catch(() => [] as string[]);
    const read = (f: string[]) =>
      readMedia(
        { artistId },
        {
          savedTitle,
          platform,
          caption: post?.caption ?? null,
          views: post?.views ?? null,
          postedAt: post?.postedAt.toISOString() ?? null,
          durationSec: row.durationSec,
          transcript: cues?.length ? cuesToText(cues) : null,
          knownSongs: songs,
          framePaths: f,
        },
      );
    const card = await read(frames).catch(() => read(frames.slice(0, 3)));
    const { title, label, song, ...videoCard } = card;
    await db.update(media).set({ title, label, song, videoCard }).where(eq(media.id, row.id));
    return true;
  } catch (err) {
    console.warn(`[media.understand] ${row.id}: ${(err as Error).message.slice(0, 200)}`);
    return false;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Every original video in the gallery (not the clips the app made). */
export async function understandGallery(artistId: string, opts: { force?: boolean } = {}) {
  const rows = await db
    .select({ id: media.id })
    .from(media)
    .where(and(eq(media.artistId, artistId), inArray(media.kind, ["archive", "raw"])));
  let ok = 0;
  for (let i = 0; i < rows.length; i += 4) {
    const res = await Promise.all(rows.slice(i, i + 4).map((r) => understandMedia(artistId, r.id, opts)));
    ok += res.filter(Boolean).length;
  }
  return { total: rows.length, ok };
}

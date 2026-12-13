import { randomUUID } from "node:crypto";
import { mkdir, stat as fsStat } from "node:fs/promises";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import type { Media, MediaKind } from "../contracts";
import { config } from "../config";
import { db } from "../db/client";
import { extractThumb, probe } from "../video";
import { archiveItems, media, plannedPosts, posts } from "../db/schema";
import { getPlannedPostRow } from "./artist";
import { badRequest, notFound } from "./errors";
import { toMedia } from "./mappers";
import { startJob } from "./jobs";
import { stepsFor } from "../jobs/definitions";

export const MAX_UPLOAD_BYTES = 500 * 1024 ** 2;
const ALLOWED = /^(video\/(mp4|quicktime|webm)|image\/(jpeg|png|webp))$/;

const EXT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");
export const uploadRoot = () => path.resolve(REPO_ROOT, config.uploadDir);

export async function prepareUpload(artistId: string, mime: string) {
  if (!ALLOWED.test(mime)) throw badRequest("bad_type", "Încarcă un video (MP4, MOV, WebM) sau o imagine (JPG, PNG, WebP).");
  const id = randomUUID();
  const rel = path.join(artistId, `${id}.${EXT[mime]}`);
  await mkdir(path.join(uploadRoot(), artistId), { recursive: true });
  return { id, rel, abs: path.join(uploadRoot(), rel) };
}

export async function finishUpload(args: { artistId: string; id: string; rel: string; mime: string; plannedPostId?: string; kind?: MediaKind; title?: string }) {
  if (args.kind === "archive" && !args.mime.startsWith("video/")) throw badRequest("not_video", "În arhivă intră doar video-uri (MP4, MOV, WebM).");
  if (args.plannedPostId) await getPlannedPostRow(args.artistId, args.plannedPostId);
  let meta: { durationSec: number | null; width: number | null; height: number | null } = { durationSec: null, width: null, height: null };
  if (args.mime.startsWith("video/")) {
    try {
      const p = await probe(path.join(uploadRoot(), args.rel));
      meta = { durationSec: p.durationSec, width: p.width, height: p.height };
    } catch (err) {
      console.warn(`[media] ffprobe failed for ${args.id}: ${(err as Error).message}`);
    }
  }
  const [row] = await db
    .insert(media)
    .values({
      id: args.id,
      artistId: args.artistId,
      plannedPostId: args.plannedPostId ?? null,
      kind: args.kind ?? "raw",
      ...(args.kind === "archive" ? { title: args.title?.trim() || null, sourcePlatform: "upload" } : {}),
      path: args.rel,
      mime: args.mime,
      ...meta,
    })
    .returning();
  if (args.mime.startsWith("video/")) await ensureThumb(row!).catch(() => null);
  if (args.plannedPostId && args.kind !== "archive") {
    await db
      .update(plannedPosts)
      .set({ status: "media_ready" })
      .where(and(eq(plannedPosts.id, args.plannedPostId), eq(plannedPosts.status, "approved")));
  }
  if (args.kind === "archive") {
    await db.insert(archiveItems).values({
      artistId: args.artistId,
      source: "upload",
      title: args.title?.trim() || "Clip live",
      durationSec: meta.durationSec,
      status: "ready",
      mediaId: row!.id,
      publishedAt: new Date(),
    });
  }
  if (args.kind === "archive" || !args.kind) {
    if (args.mime.startsWith("video/")) {
      await startJob({ type: "media.understand", steps: stepsFor("media.understand"), input: { artistId: args.artistId, mediaId: row!.id }, artistId: args.artistId }).catch(() => null);
    }
  }
  return toMedia(row!);
}

export async function listMedia(artistId: string, kind?: MediaKind): Promise<Media[]> {
  const rows = await db
    .select({ m: media, views: posts.views, source: posts.source, capturedAt: posts.capturedAt })
    .from(media)
    .leftJoin(posts, eq(posts.id, media.postId))
    .where(kind ? and(eq(media.artistId, artistId), eq(media.kind, kind)) : eq(media.artistId, artistId))
    .orderBy(desc(media.createdAt));
  return rows.map((r) =>
    toMedia(r.m, {
      views: r.views != null && r.source && r.capturedAt ? { value: r.views, delta7d: null, source: r.source, capturedAt: r.capturedAt.toISOString() } : null,
    }),
  );
}

/** Makes (once) a still from ~1 s into the video, next to the file. Returns its absolute path. */
export async function ensureThumb(row: typeof media.$inferSelect): Promise<string | null> {
  if (!row.mime.startsWith("video/")) return null;
  if (row.thumbPath) {
    const abs = path.join(uploadRoot(), row.thumbPath);
    if (await fsStat(abs).catch(() => null)) return abs;
  }
  const rel = row.path.replace(/\.[^./]+$/, "") + ".thumb.jpg";
  const abs = path.join(uploadRoot(), rel);
  const at = row.durationSec && row.durationSec < 2 ? 0 : 1;
  if (!(await extractThumb(path.join(uploadRoot(), row.path), abs, at))) return null;
  await db.update(media).set({ thumbPath: rel }).where(eq(media.id, row.id));
  return abs;
}

export async function mediaThumb(artistId: string, id: string) {
  const row = await getMediaRow(artistId, id);
  const abs = await ensureThumb(row);
  if (!abs) throw notFound("file");
  const info = await fsStat(abs);
  return { abs, size: info.size, mime: "image/jpeg" };
}

export async function getMediaRow(artistId: string, id: string) {
  const [row] = await db.select().from(media).where(and(eq(media.id, id), eq(media.artistId, artistId)));
  if (!row) throw notFound("file");
  return row;
}

export async function mediaFile(artistId: string, id: string) {
  const row = await getMediaRow(artistId, id);
  const abs = path.join(uploadRoot(), row.path);
  const info = await fsStat(abs).catch(() => null);
  if (!info) throw notFound("file");
  return { abs, size: info.size, mime: row.mime };
}

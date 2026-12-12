import { randomUUID } from "node:crypto";
import { mkdir, stat as fsStat } from "node:fs/promises";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import type { Media, MediaKind } from "../contracts";
import { config } from "../config";
import { db } from "../db/client";
import { probe } from "../video";
import { archiveItems, media, plannedPosts } from "../db/schema";
import { getPlannedPostRow } from "./artist";
import { badRequest, notFound } from "./errors";
import { toMedia } from "./mappers";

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

/** Repo root (this file is packages/core/src/services); relative UPLOAD_DIR resolves from there. */
const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");
export const uploadRoot = () => path.resolve(REPO_ROOT, config.uploadDir);

/** Reserves an id and a path for an upload; the API streams the bytes there. */
export async function prepareUpload(artistId: string, mime: string) {
  if (!ALLOWED.test(mime)) throw badRequest("bad_type", "Încarcă un video (MP4, MOV, WebM) sau o imagine (JPG, PNG, WebP).");
  const id = randomUUID();
  const rel = path.join(artistId, `${id}.${EXT[mime]}`);
  await mkdir(path.join(uploadRoot(), artistId), { recursive: true });
  return { id, rel, abs: path.join(uploadRoot(), rel) };
}

/** Saves the media row once the file is on disk; an approved post with media becomes media_ready. */
export async function finishUpload(args: { artistId: string; id: string; rel: string; mime: string; plannedPostId?: string; kind?: MediaKind; title?: string }) {
  if (args.kind === "archive" && !args.mime.startsWith("video/")) throw badRequest("not_video", "În arhivă intră doar video-uri (MP4, MOV, WebM).");
  if (args.plannedPostId) await getPlannedPostRow(args.artistId, args.plannedPostId);
  // Duration and size from ffprobe (best effort: an unreadable file still uploads).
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
      path: args.rel,
      mime: args.mime,
      ...meta,
    })
    .returning();
  if (args.plannedPostId && args.kind !== "archive") {
    await db
      .update(plannedPosts)
      .set({ status: "media_ready" })
      .where(and(eq(plannedPosts.id, args.plannedPostId), eq(plannedPosts.status, "approved")));
  }
  // A live clip uploaded for Content refresh goes straight into the archive, ready to use.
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
  return toMedia(row!);
}

export async function listMedia(artistId: string, kind?: MediaKind): Promise<Media[]> {
  const rows = await db
    .select()
    .from(media)
    .where(kind ? and(eq(media.artistId, artistId), eq(media.kind, kind)) : eq(media.artistId, artistId))
    .orderBy(desc(media.createdAt));
  return rows.map(toMedia);
}

export async function getMediaRow(artistId: string, id: string) {
  const [row] = await db.select().from(media).where(and(eq(media.id, id), eq(media.artistId, artistId)));
  if (!row) throw notFound("file");
  return row;
}

/** Absolute path + size for streaming GET /api/media/:id/file. */
export async function mediaFile(artistId: string, id: string) {
  const row = await getMediaRow(artistId, id);
  const abs = path.join(uploadRoot(), row.path);
  const info = await fsStat(abs).catch(() => null);
  if (!info) throw notFound("file");
  return { abs, size: info.size, mime: row.mime };
}

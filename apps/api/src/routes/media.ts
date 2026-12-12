import { createReadStream, createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import Busboy from "busboy";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { CoverRequest, EditRequest, JobAccepted, Media, MediaList, MediaQuery, ShortsRequest } from "@bckstage/core/contracts";
import * as svc from "@bckstage/core/services";
import type { Context } from "hono";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

const artistOf = (c: Context<AppEnv>) => svc.requireArtist(c.get("viewer"));

/**
 * Streams one multipart file straight to disk (never buffered in memory, up
 * to 500 MB). Fields: `file` and optional `plannedPostId` (or ?plannedPostId=).
 */
function receiveUpload(c: Context<AppEnv>, artistId: string) {
  return new Promise<{ id: string; rel: string; abs: string; mime: string; fields: Record<string, string> }>((resolve, reject) => {
    const fields: Record<string, string> = {};
    let saving: Promise<void> | null = null;
    let saved: { id: string; rel: string; abs: string; mime: string } | null = null;
    let tooBig = false;
    const bb = Busboy({ headers: c.env.incoming.headers, limits: { files: 1, fileSize: svc.MAX_UPLOAD_BYTES } });
    bb.on("field", (name, value) => (fields[name] = value));
    bb.on("file", (_name, stream, info) => {
      saving = (async () => {
        const target = await svc.prepareUpload(artistId, info.mimeType);
        stream.on("limit", () => (tooBig = true));
        await pipeline(stream, createWriteStream(target.abs));
        saved = { ...target, mime: info.mimeType };
      })().catch((err) => {
        stream.resume();
        throw err;
      });
    });
    bb.on("error", reject);
    bb.on("close", async () => {
      try {
        await saving;
        if (tooBig && saved) {
          await unlink((saved as { abs: string }).abs).catch(() => {});
          return reject(new svc.ServiceError(400, "too_big", "That file is over 500 MB."));
        }
        if (!saved) return reject(svc.badRequest("no_file", "Choose a file to upload."));
        resolve({ ...(saved as { id: string; rel: string; abs: string; mime: string }), fields });
      } catch (err) {
        reject(err);
      }
    });
    c.env.incoming.pipe(bb);
  });
}

export const media = new Hono<AppEnv>()
  .post("/media", bodyLimit({ maxSize: svc.MAX_UPLOAD_BYTES + 1024 ** 2, onError: (c) => c.json({ error: { code: "too_big", message: "That file is over 500 MB." } }, 413) }), async (c) => {
    const artistId = artistOf(c);
    const up = await receiveUpload(c, artistId);
    const plannedPostId = up.fields.plannedPostId || c.req.query("plannedPostId") || undefined;
    try {
      return reply(c, Media, await svc.finishUpload({ artistId, id: up.id, rel: up.rel, mime: up.mime, plannedPostId }), 201);
    } catch (err) {
      await unlink(up.abs).catch(() => {});
      throw err;
    }
  })
  .get("/media", validate("query", MediaQuery), async (c) => reply(c, MediaList, await svc.listMedia(artistOf(c), c.req.valid("query").kind)))
  .get("/media/:id/file", async (c) => {
    const file = await svc.mediaFile(artistOf(c), c.req.param("id"));
    const range = c.req.header("range")?.match(/bytes=(\d*)-(\d*)/);
    const headers: Record<string, string> = { "Content-Type": file.mime, "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
    if (range && file.size > 0) {
      const start = range[1] ? Number(range[1]) : Math.max(0, file.size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), file.size - 1) : file.size - 1;
      if (start > end || start >= file.size) return c.body(null, 416, { "Content-Range": `bytes */${file.size}` });
      const stream = Readable.toWeb(createReadStream(file.abs, { start, end })) as ReadableStream;
      return c.body(stream, 206, { ...headers, "Content-Range": `bytes ${start}-${end}/${file.size}`, "Content-Length": String(end - start + 1) });
    }
    return c.body(Readable.toWeb(createReadStream(file.abs)) as ReadableStream, 200, { ...headers, "Content-Length": String(file.size) });
  })
  // ---- Tools
  .post("/tools/shorts", validate("json", ShortsRequest), async (c) =>
    reply(c, JobAccepted, await svc.startShorts(artistOf(c), c.req.valid("json").mediaId), 202),
  )
  .post("/tools/edit", validate("json", EditRequest), async (c) => reply(c, JobAccepted, await svc.startEdit(artistOf(c), c.req.valid("json")), 202))
  .post("/tools/cover", validate("json", CoverRequest), async (c) => reply(c, JobAccepted, await svc.startCover(artistOf(c), c.req.valid("json")), 202));

import { createReadStream, createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import Busboy from "busboy";
import { Hono } from "hono";
import { ArchiveResponse, CoverRequest, ReleasesResponse, EditRequest, JobAccepted, Media, MediaList, MediaQuery, RefreshRequest, ShortsRequest } from "@bckstage/core/contracts";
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
    // An error while saving (e.g. a file type we don't accept) is kept here and returned on
    // "close". Rethrowing it from the handler left a rejected promise nobody awaited yet, and
    // Node stopped the whole API on that unhandled rejection.
    let failure: unknown = null;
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
        failure = err;
      });
    });
    bb.on("error", reject);
    bb.on("close", async () => {
      try {
        await saving;
        if (failure) return reject(failure);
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
  // No hono bodyLimit here: it touches c.req.raw.body, which makes node-server start reading the
  // request into a web stream and steals chunks from busboy (big uploads stall). Check the header instead;
  // busboy's fileSize limit catches bodies that lie about their length.
  .post("/media", async (c) => {
    const declared = Number(c.req.header("content-length") ?? 0);
    if (declared > svc.MAX_UPLOAD_BYTES + 1024 ** 2) {
      return c.json({ error: { code: "too_big", message: "That file is over 500 MB." } }, 413);
    }
    const artistId = artistOf(c);
    const up = await receiveUpload(c, artistId);
    const plannedPostId = up.fields.plannedPostId || c.req.query("plannedPostId") || undefined;
    // kind=archive: a live clip for Content refresh (multipart field or query). Other kinds are set by the server.
    const kind = (up.fields.kind || c.req.query("kind")) === "archive" ? ("archive" as const) : undefined;
    const title = up.fields.title || c.req.query("title") || undefined;
    try {
      return reply(c, Media, await svc.finishUpload({ artistId, id: up.id, rel: up.rel, mime: up.mime, plannedPostId, kind, title }), 201);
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
  // ---- Content refresh (archive → new clips)
  .get("/archive", async (c) => reply(c, ArchiveResponse, await svc.listArchive(artistOf(c))))
  .get("/releases", async (c) => reply(c, ReleasesResponse, await svc.listReleases(artistOf(c))))
  .post("/archive/import", async (c) => reply(c, JobAccepted, await svc.startArchiveImport(artistOf(c)), 202))
  .post("/refresh", validate("json", RefreshRequest), async (c) => reply(c, JobAccepted, await svc.startRefresh(artistOf(c), c.req.valid("json")), 202))
  .post("/tools/cover", validate("json", CoverRequest), async (c) => reply(c, JobAccepted, await svc.startCover(artistOf(c), c.req.valid("json")), 202));

import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import type { CoverRequest, EditRequest } from "../contracts";
import { db } from "../db/client";
import { media, releases } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { getMediaRow } from "./media";
import { badRequest, notFound } from "./errors";
import { startJob } from "./jobs";

export async function startShorts(artistId: string, mediaId: string) {
  const file = await getMediaRow(artistId, mediaId);
  if (!file.mime.startsWith("video/")) throw badRequest("not_video", "Shorts need a video.");
  return { jobId: await startJob({ type: "video.edit", steps: stepsFor("video.edit"), input: { mode: "shorts", mediaId }, artistId }) };
}

export async function startEdit(artistId: string, body: EditRequest) {
  const file = await getMediaRow(artistId, body.mediaId);
  if (!file.mime.startsWith("video/")) throw badRequest("not_video", "Only videos can be trimmed.");
  if (body.trim.end <= body.trim.start) throw badRequest("bad_trim", "The end must be after the start.");
  return { jobId: await startJob({ type: "video.edit", steps: stepsFor("video.edit"), input: { mode: "edit", ...body }, artistId }) };
}

export async function startCover(artistId: string, body: z.infer<typeof CoverRequest>) {
  const [rel] = await db.select().from(releases).where(and(eq(releases.id, body.releaseId), eq(releases.artistId, artistId)));
  if (!rel) throw notFound("release");
  return { jobId: await startJob({ type: "cover.generate", steps: stepsFor("cover.generate"), input: body, artistId }) };
}

/**
 * Reads the numbers on an uploaded stats screenshot (Claude vision in live mode;
 * the demo reader says it can't read it, so nothing is ever invented).
 * Saved metrics carry source "screenshot".
 */
export async function startScreenshotRead(artistId: string, mediaId: string) {
  const file = await getMediaRow(artistId, mediaId);
  if (!file.mime.startsWith("image/")) throw badRequest("not_image", "Upload a screenshot (JPG, PNG or WebP).");
  await db.update(media).set({ kind: "screenshot" }).where(eq(media.id, mediaId));
  const steps = stepsFor("scrape.artist").map((s) => (s.key === "posts" ? { ...s, label: "Reading your screenshot" } : s.key === "metrics" ? { ...s, label: "Saving the numbers" } : s));
  return { jobId: await startJob({ type: "scrape.artist", steps, input: { mode: "screenshot", mediaId, artistId }, artistId }) };
}

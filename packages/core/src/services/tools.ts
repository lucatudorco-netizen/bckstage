import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import type { CoverRequest, EditRequest } from "../contracts";
import { db } from "../db/client";
import { releases } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { getMediaRow } from "./media";
import { badRequest, notFound } from "./errors";
import { startJob } from "./jobs";

export async function startShorts(artistId: string, mediaId: string) {
  const file = await getMediaRow(artistId, mediaId);
  if (!file.mime.startsWith("video/")) throw badRequest("not_video", "Pentru Shorts ai nevoie de un video.");
  return { jobId: await startJob({ type: "video.edit", steps: stepsFor("video.edit"), input: { mode: "shorts", mediaId }, artistId }) };
}

export async function startEdit(artistId: string, body: EditRequest) {
  const file = await getMediaRow(artistId, body.mediaId);
  if (!file.mime.startsWith("video/")) throw badRequest("not_video", "Doar video-urile se pot tăia.");
  if (body.trim.end <= body.trim.start) throw badRequest("bad_trim", "Finalul trebuie să fie după început.");
  return { jobId: await startJob({ type: "video.edit", steps: stepsFor("video.edit"), input: { mode: "edit", ...body }, artistId }) };
}

export async function startCover(artistId: string, body: z.infer<typeof CoverRequest>) {
  const [rel] = await db.select().from(releases).where(and(eq(releases.id, body.releaseId), eq(releases.artistId, artistId)));
  if (!rel) throw notFound("release");
  return { jobId: await startJob({ type: "cover.generate", steps: stepsFor("cover.generate"), input: body, artistId }) };
}

import { and, eq, inArray } from "drizzle-orm";
import type { DecisionRequest, PlannedPost, PlannedPostPatch } from "../contracts";
import { isLive } from "../config";
import { db } from "../db/client";
import { media, plannedPosts, preferences, publishJobs } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { getPlannedPost, getPlannedPostRow } from "./artist";
import { badRequest, conflict } from "./errors";
import { startJob } from "./jobs";

/** Artist decision in Review. Reject is learned as a preference (principle 7). */
export async function decide(artistId: string, id: string, body: DecisionRequest): Promise<PlannedPost> {
  const row = await getPlannedPostRow(artistId, id);
  if (row.status !== "pending_artist") throw conflict("bad_status", "This post was already decided.");
  if (body.decision === "approve") {
    await db.update(plannedPosts).set({ status: "approved" }).where(eq(plannedPosts.id, id));
  } else {
    const reason = body.reason?.trim() || "Not for me";
    await db.update(plannedPosts).set({ status: "rejected", rejectReason: reason }).where(eq(plannedPosts.id, id));
    const value = row.format || row.title;
    const [existing] = await db
      .select()
      .from(preferences)
      .where(and(eq(preferences.artistId, artistId), eq(preferences.kind, "rejected_format"), eq(preferences.value, value)));
    if (existing) {
      await db.update(preferences).set({ learnedFrom: existing.learnedFrom + 1 }).where(eq(preferences.id, existing.id));
    } else {
      await db.insert(preferences).values({ artistId, kind: "rejected_format", value, sourcePlannedPostId: id });
    }
  }
  return getPlannedPost(artistId, id);
}

/** Caption, hashtags, platforms, attached media. Attaching media to an approved post makes it media_ready. */
export async function patchPlannedPost(artistId: string, id: string, patch: PlannedPostPatch): Promise<PlannedPost> {
  const row = await getPlannedPostRow(artistId, id);
  if (["publishing", "posted"].includes(row.status)) throw conflict("already_posted", "This post already went out.");
  if (patch.platforms && patch.platforms.length === 0) throw badRequest("no_platform", "Pick at least one platform.");
  const set: Partial<typeof plannedPosts.$inferInsert> = {};
  if (patch.caption !== undefined) set.caption = patch.caption;
  if (patch.hashtags !== undefined) set.hashtags = patch.hashtags;
  if (patch.platforms !== undefined) set.platforms = patch.platforms;
  if (patch.mediaIds) {
    const owned = patch.mediaIds.length
      ? await db.select({ id: media.id }).from(media).where(and(eq(media.artistId, artistId), inArray(media.id, patch.mediaIds)))
      : [];
    if (owned.length !== patch.mediaIds.length) throw badRequest("bad_media", "One of those files isn't in your library.");
    await db.update(media).set({ plannedPostId: null }).where(eq(media.plannedPostId, id));
    if (owned.length) await db.update(media).set({ plannedPostId: id }).where(inArray(media.id, patch.mediaIds));
    if (owned.length && (row.status === "approved" || row.status === "missed")) set.status = "media_ready";
    if (!owned.length && row.status === "media_ready") set.status = "approved";
  }
  if (Object.keys(set).length) await db.update(plannedPosts).set(set).where(eq(plannedPosts.id, id));
  return getPlannedPost(artistId, id);
}

export async function startCaption(artistId: string, id: string) {
  const row = await getPlannedPostRow(artistId, id);
  const [file] = await db.select({ id: media.id }).from(media).where(eq(media.plannedPostId, id)).limit(1);
  if (!file) throw conflict("no_media", "Upload your video first, then I'll write the caption.");
  const jobId = await startJob({ type: "caption.generate", steps: stepsFor("caption.generate"), input: { plannedPostId: row.id, mediaId: file.id }, artistId });
  return { jobId };
}

/** Approve & Publish: only from media_ready (409 otherwise). One publish record per platform. */
export async function startPublish(artistId: string, id: string) {
  const row = await getPlannedPostRow(artistId, id);
  if (row.status !== "media_ready") {
    throw conflict("not_ready", row.status === "approved" ? "Add your video before publishing." : "This post can't be published right now.");
  }
  if (!row.platforms.length) throw badRequest("no_platform", "Pick at least one platform.");
  await db.update(plannedPosts).set({ status: "publishing" }).where(eq(plannedPosts.id, id));
  await db.insert(publishJobs).values(row.platforms.map((platform) => ({ plannedPostId: id, platform, provider: isLive("zernio") ? ("zernio" as const) : ("demo" as const) })));
  const jobId = await startJob({
    type: "post.publish",
    steps: stepsFor("post.publish", { platforms: row.platforms }),
    input: { plannedPostId: id },
    artistId,
  });
  return { jobId };
}

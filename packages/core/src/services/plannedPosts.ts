import { and, eq, inArray } from "drizzle-orm";
import type { DecisionRequest, PlannedPost, PlannedPostPatch, PublishRequestBody } from "../contracts";
import { isLive } from "../config";
import { db } from "../db/client";
import { media, plannedPosts, preferences, publishJobs } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { getArtist, getPlannedPost, getPlannedPostRow } from "./artist";
import { badRequest, conflict } from "./errors";
import { startJob } from "./jobs";
import { formatName } from "../agents/refs";

// "live_crew" → "Clipuri live cu crew-ul": the format as the artist reads it. A learned
// rejected_format stored by this name still matches posts in that format (policy.itemMatches).

/** POST /api/planned-posts/:id/undo: back to Review (pending_artist), and forget what this reject taught. */
export async function undoDecision(artistId: string, id: string): Promise<PlannedPost> {
  const row = await getPlannedPostRow(artistId, id);
  if (!["approved", "rejected"].includes(row.status)) throw conflict("bad_status", "Nu mai poți anula decizia pentru postarea asta.");
  await db
    .update(plannedPosts)
    .set({ status: "pending_artist", rejectReason: null, approvedAt: null, approvedBy: null })
    .where(eq(plannedPosts.id, row.id));
  if (row.status !== "rejected") return getPlannedPost(artistId, id);
  await db.delete(preferences).where(and(eq(preferences.artistId, artistId), eq(preferences.sourcePlannedPostId, row.id), eq(preferences.kind, "note")));
  const value = row.format ? formatName(row.format) : row.title;
  const [counter] = await db.select().from(preferences).where(and(eq(preferences.artistId, artistId), eq(preferences.kind, "rejected_format"), eq(preferences.value, value)));
  if (counter && counter.learnedFrom > 1) await db.update(preferences).set({ learnedFrom: counter.learnedFrom - 1 }).where(eq(preferences.id, counter.id));
  else if (counter) await db.delete(preferences).where(eq(preferences.id, counter.id));
  return getPlannedPost(artistId, id);
}

/** Artist decision in Review. Reject is learned as a preference (principle 7). */
export async function decide(artistId: string, id: string, body: DecisionRequest): Promise<PlannedPost> {
  const row = await getPlannedPostRow(artistId, id);
  if (row.status !== "pending_artist") throw conflict("bad_status", "Ai decis deja pentru postarea asta.");
  if (body.decision === "approve") {
    const artist = await getArtist(artistId);
    await db.update(plannedPosts).set({ status: "approved", approvedAt: new Date(), approvedBy: artist.userId }).where(eq(plannedPosts.id, id));
  } else {
    const reason = body.reason?.trim() || "Nu e pentru mine";
    await db.update(plannedPosts).set({ status: "rejected", rejectReason: reason }).where(eq(plannedPosts.id, id));
    // The artist's own words are kept too: the agents read notes next to rejected formats.
    if (body.reason?.trim()) {
      await db.insert(preferences).values({ artistId, kind: "note", value: `Respins „${row.title}”: ${reason}`, sourcePlannedPostId: id });
    }
    const value = row.format ? formatName(row.format) : row.title;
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
  if (["publishing", "posted"].includes(row.status)) throw conflict("already_posted", "Postarea a fost deja publicată.");
  if (patch.platforms && patch.platforms.length === 0) throw badRequest("no_platform", "Alege cel puțin o platformă.");
  const set: Partial<typeof plannedPosts.$inferInsert> = {};
  if (patch.caption !== undefined) set.caption = patch.caption;
  if (patch.hashtags !== undefined) set.hashtags = patch.hashtags;
  if (patch.platforms !== undefined) set.platforms = patch.platforms;
  if (patch.mediaIds) {
    const owned = patch.mediaIds.length
      ? await db.select({ id: media.id }).from(media).where(and(eq(media.artistId, artistId), inArray(media.id, patch.mediaIds)))
      : [];
    if (owned.length !== patch.mediaIds.length) throw badRequest("bad_media", "Unul dintre fișiere nu e în biblioteca ta.");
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
  if (!file) throw conflict("no_media", "Încarcă întâi video-ul, apoi scriu caption-ul.");
  const jobId = await startJob({ type: "caption.generate", steps: stepsFor("caption.generate"), input: { plannedPostId: row.id, mediaId: file.id }, artistId });
  return { jobId };
}

/** Approve & Publish: only from media_ready (409 otherwise). One publish record per platform. */
/**
 * One-click publish after approval (non-negotiable 4). Two guards: the post
 * must be media_ready AND carry an approval stamp. TikTok needs the artist's
 * explicit consent from the UI checkbox (never assumed).
 */
export async function startPublish(artistId: string, id: string, body: PublishRequestBody = {}) {
  const row = await getPlannedPostRow(artistId, id);
  if (row.status !== "media_ready") {
    throw conflict("not_ready", row.status === "approved" ? "Adaugă video-ul înainte să publici." : "Postarea nu poate fi publicată acum.");
  }
  if (!row.approvedAt) throw conflict("not_approved", "Aprobă postarea înainte s-o publici.");
  if (!row.platforms.length) throw badRequest("no_platform", "Alege cel puțin o platformă.");
  if (row.platforms.includes("tiktok") && !(body.tiktok?.contentPreviewConfirmed && body.tiktok.expressConsentGiven)) {
    throw badRequest("tiktok_consent", "Bifează căsuța TikTok înainte să publici.");
  }
  // Conditional update: a double tap can't start two publish jobs.
  const claimed = await db
    .update(plannedPosts)
    .set({ status: "publishing" })
    .where(and(eq(plannedPosts.id, id), eq(plannedPosts.status, "media_ready")))
    .returning({ id: plannedPosts.id });
  if (!claimed.length) throw conflict("already_publishing", "Postarea se publică deja.");
  const provider = isLive("zernio") ? ("zernio" as const) : ("demo" as const);
  const existing = await db.select().from(publishJobs).where(eq(publishJobs.plannedPostId, id));
  for (const platform of row.platforms) {
    const prev = existing.find((r) => r.platform === platform);
    if (prev?.status === "posted") continue; // a retry never re-posts a platform that went out
    await db
      .insert(publishJobs)
      .values({ plannedPostId: id, platform, provider })
      .onConflictDoUpdate({ target: [publishJobs.plannedPostId, publishJobs.platform], set: { status: "queued", error: null, provider } });
  }
  const pending = row.platforms.filter((p) => existing.find((r) => r.platform === p)?.status !== "posted");
  const jobId = await startJob({
    type: "post.publish",
    steps: stepsFor("post.publish", { platforms: pending }),
    input: { plannedPostId: id, tiktok: body.tiktok ?? null },
    artistId,
  });
  return { jobId };
}

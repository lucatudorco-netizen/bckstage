/**
 * post.publish: one step per platform. The provider (Zernio or demo) gets the
 * media + caption; we poll until every platform settles, then update
 * publish_jobs and the planned post (posted, or back to media_ready on failure).
 */
import { and, desc, eq, inArray } from "drizzle-orm";
import type { PublishPlatform, PublishRequestBody } from "../contracts";
import { db } from "../db/client";
import { media, plannedPosts, publishJobs, socialAccounts } from "../db/schema";
import { getPostingProvider } from "../integrations";
import type { PlatformPublishState } from "../integrations/types";
import { JobFailure, pause, type JobRun } from "../jobs/run";
import { platformName } from "../services/metrics";
import { mediaFile } from "../services/media";
import { notify } from "../services/notify";

const POLL_MS = 2_000;
const MAX_POLLS = 150; // ~5 minutes

export async function postPublish(job: JobRun) {
  const { plannedPostId, tiktok } = job.input<{ plannedPostId: string; tiktok?: PublishRequestBody["tiktok"] | null }>();
  const artistId = job.row.artistId!;
  const [post] = await db.select().from(plannedPosts).where(eq(plannedPosts.id, plannedPostId));
  if (!post) throw new JobFailure("no_post", "We couldn't find this post.");
  // Second guard (after media_ready): nothing goes out without the artist's approval.
  if (!post.approvedAt) throw new JobFailure("not_approved", "Approve this post before publishing it.");
  await job.start();

  // Platforms still to publish (a retry skips the ones already posted).
  const records = await db.select().from(publishJobs).where(eq(publishJobs.plannedPostId, plannedPostId)).orderBy(desc(publishJobs.createdAt));
  const pending = records.filter((r) => r.status === "queued");
  const platforms = [...new Set(pending.map((r) => r.platform))] as PublishPlatform[];
  if (!platforms.length) throw new JobFailure("nothing_to_publish", "There's nothing left to publish.");

  // Prefer edited/short versions over the raw upload.
  const files = await db.select().from(media).where(eq(media.plannedPostId, plannedPostId)).orderBy(desc(media.createdAt));
  const file = files.find((f) => f.kind === "edited" || f.kind === "short") ?? files[0];
  if (!file) throw new JobFailure("no_media", "Add your video before publishing.");
  const disk = await mediaFile(artistId, file.id);
  const accounts = await db
    .select()
    .from(socialAccounts)
    .where(and(eq(socialAccounts.artistId, artistId), inArray(socialAccounts.platform, platforms)));

  const provider = getPostingProvider();
  for (const p of platforms) await job.setStepStatus(p, "running");
  const setRecords = async (states: PlatformPublishState[]) => {
    for (const s of states) {
      const rec = pending.find((r) => r.platform === s.platform);
      if (!rec) continue;
      await db
        .update(publishJobs)
        .set({ status: s.status, externalPostId: s.externalPostId, url: s.url, error: s.error, provider: provider.name })
        .where(eq(publishJobs.id, rec.id));
      if (s.status === "posted") await job.setStepStatus(s.platform, "done");
      if (s.status === "failed") await job.setStepStatus(s.platform, "failed");
    }
  };

  let states: PlatformPublishState[];
  try {
    const res = await provider.publish({
      plannedPostId,
      caption: post.caption,
      hashtags: post.hashtags,
      mediaPath: disk.abs,
      mime: disk.mime,
      platforms: platforms.map((p) => ({ platform: p, accountId: accounts.find((a) => a.platform === p)?.providerAccountId ?? null })),
      tiktok: tiktok ?? undefined,
    });
    states = res.states;
    await setRecords(states);
    for (let i = 0; i < MAX_POLLS && states.some((s) => s.status === "queued" || s.status === "publishing"); i++) {
      await pause(POLL_MS);
      states = await provider.getPublishState(res.providerPostId);
      await setRecords(states);
    }
  } catch (err) {
    const message = (err as { userMessage?: string }).userMessage ?? "The platform didn't accept the post.";
    states = platforms.map((p) => ({ platform: p, status: "failed" as const, externalPostId: null, url: null, error: message }));
    await setRecords(states);
  }

  // Anything still not settled after polling counts as failed (can be retried).
  states = states.map((s) => (s.status === "posted" || s.status === "failed" ? s : { ...s, status: "failed" as const, error: "Timed out" }));
  await setRecords(states);
  const all = await db.select().from(publishJobs).where(eq(publishJobs.plannedPostId, plannedPostId));
  const failed = states.filter((s) => s.status === "failed");
  const everyPlatformPosted = post.platforms.every((p) => all.some((r) => r.platform === p && r.status === "posted"));

  if (everyPlatformPosted) {
    await db.update(plannedPosts).set({ status: "posted" }).where(eq(plannedPosts.id, plannedPostId));
    await notify({ artistId, type: "published", title: "It's live", body: post.title, deepLink: `/post/${plannedPostId}`, plannedPostId, dedupeKey: `published:${plannedPostId}` });
    await job.done({ states });
    return;
  }
  await db.update(plannedPosts).set({ status: "media_ready" }).where(eq(plannedPosts.id, plannedPostId));
  const names = failed.map((s) => platformName(s.platform)).join(", ");
  await notify({
    artistId,
    type: "publish_failed",
    title: "Couldn't post everywhere",
    body: `${names}: ${failed[0]?.error ?? "try again"}`,
    deepLink: `/post/${plannedPostId}`,
    plannedPostId,
    dedupeKey: `publish_failed:${plannedPostId}:${job.id}`,
  });
  if (failed.length === states.length) throw new JobFailure("publish_failed", failed[0]?.error ?? "The post didn't go out. Try again.");
  await job.done({ states, partial: true });
}

/**
 * Content refresh (plan/16 B1): the artist's existing videos (archive) and new
 * clips cut from them. Import and generation run in the worker.
 */
import { and, desc, eq, inArray } from "drizzle-orm";
import type { ArchiveItem, RefreshRequest, ReleasesResponse } from "../contracts";
import { db } from "../db/client";
import { archiveItems, jobs, releases } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { badRequest, conflict } from "./errors";
import { startJob } from "./jobs";
import { getPlannedPostRow } from "./artist";

export const toArchiveItem = (r: typeof archiveItems.$inferSelect): ArchiveItem => ({
  id: r.id,
  source: r.source,
  title: r.title,
  url: r.url,
  thumbUrl: r.thumbUrl,
  durationSec: r.durationSec,
  views: r.views != null && r.viewsSource ? { value: r.views, delta7d: null, source: r.viewsSource, capturedAt: r.capturedAt.toISOString() } : null,
  publishedAt: r.publishedAt?.toISOString() ?? null,
  status: r.status,
  mediaId: r.mediaId,
  failureReason: r.status === "failed" ? (r.failureReason ?? "We couldn't save a copy of this video.") : null,
});

export async function listArchive(artistId: string) {
  const rows = await db.select().from(archiveItems).where(eq(archiveItems.artistId, artistId)).orderBy(desc(archiveItems.publishedAt), desc(archiveItems.capturedAt));
  return { items: rows.map(toArchiveItem) };
}

/** One import at a time per artist. */
export async function startArchiveImport(artistId: string) {
  const [running] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(eq(jobs.artistId, artistId), eq(jobs.type, "archive.import"), inArray(jobs.status, ["queued", "running"])))
    .limit(1);
  if (running) return { jobId: running.id };
  return { jobId: await startJob({ type: "archive.import", steps: stepsFor("archive.import"), input: { artistId }, artistId }) };
}

export async function startRefresh(artistId: string, body: RefreshRequest) {
  if (body.plannedPostId) await getPlannedPostRow(artistId, body.plannedPostId);
  const ready = await db
    .select({ id: archiveItems.id })
    .from(archiveItems)
    .where(and(eq(archiveItems.artistId, artistId), eq(archiveItems.status, "ready"), body.archiveItemIds?.length ? inArray(archiveItems.id, body.archiveItemIds) : undefined));
  if (body.archiveItemIds?.length && ready.length !== new Set(body.archiveItemIds).size) {
    throw badRequest("archive_not_ready", "Some of those videos aren't in your archive yet. Import them first.");
  }
  if (!ready.length) throw conflict("archive_empty", "Your archive is empty. Import your videos or upload a live clip first.");
  return {
    jobId: await startJob({
      type: "refresh.generate",
      steps: stepsFor("refresh.generate"),
      input: { artistId, archiveItemIds: ready.map((r) => r.id), count: body.count, plannedPostId: body.plannedPostId ?? null },
      artistId,
    }),
  };
}

/** GET /api/releases: lets Tools pick a release for a cover without digging in dataRefs. */
export async function listReleases(artistId: string): Promise<ReleasesResponse> {
  const rows = await db.select().from(releases).where(eq(releases.artistId, artistId)).orderBy(desc(releases.releaseDate));
  return { items: rows.map((r) => ({ id: r.id, title: r.title, type: r.type, releaseDate: r.releaseDate, status: r.status, coverMediaId: r.coverMediaId })) };
}

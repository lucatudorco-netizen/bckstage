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
  failureReason: r.status === "failed" ? (r.failureReason ?? "N-am putut salva o copie a video-ului.") : null,
});

const normTitle = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export async function listArchive(artistId: string) {
  const rows = await db.select().from(archiveItems).where(eq(archiveItems.artistId, artistId)).orderBy(desc(archiveItems.publishedAt), desc(archiveItems.capturedAt));
  // A failed download is not worth showing once the same video is in the gallery (uploaded by hand).
  const covered = new Set(rows.filter((r) => r.status === "ready" && r.mediaId).map((r) => normTitle(r.title)));
  return { items: rows.filter((r) => !(r.status === "failed" && covered.has(normTitle(r.title)))).map(toArchiveItem) };
}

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
    throw badRequest("archive_not_ready", "Unele video-uri nu sunt încă în arhivă. Importă-le întâi.");
  }
  if (!ready.length) throw conflict("archive_empty", "Arhiva e goală. Importă video-urile tale sau încarcă un clip live.");
  return {
    jobId: await startJob({
      type: "refresh.generate",
      steps: stepsFor("refresh.generate"),
      input: { artistId, archiveItemIds: ready.map((r) => r.id), count: body.count, plannedPostId: body.plannedPostId ?? null },
      artistId,
    }),
  };
}

export async function listReleases(artistId: string): Promise<ReleasesResponse> {
  const rows = await db.select().from(releases).where(eq(releases.artistId, artistId)).orderBy(desc(releases.releaseDate));
  return { items: rows.map((r) => ({ id: r.id, title: r.title, type: r.type, releaseDate: r.releaseDate, status: r.status, coverMediaId: r.coverMediaId })) };
}

/**
 * scrape.artist: fresh posts + metrics for one artist (daily and on demand).
 * Everything comes from the connected accounts automatically.
 */
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { artists } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { ingestArtist } from "./ingest";

export async function scrapeArtist(job: JobRun) {
  const input = job.input<{ artistId?: string }>();
  const artistId = input.artistId ?? job.row.artistId;
  if (!artistId) throw new JobFailure("no_artist", "Lipsește artistul pentru acțiunea asta.");
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) throw new JobFailure("no_artist", "N-am găsit artistul.");

  const res = await job.step("posts", () => ingestArtist(artistId, { limit: 30 }));
  await job.step("metrics", async () => undefined);
  await job.done({ posts: res?.postCount ?? 0, metrics: res?.metricCount ?? 0, failures: res?.failures ?? [] });
}

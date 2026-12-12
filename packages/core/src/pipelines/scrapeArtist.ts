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
  if (!artistId) throw new JobFailure("no_artist", "No artist for this job.");
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) throw new JobFailure("no_artist", "We couldn't find this artist.");

  const res = await job.step("posts", () => ingestArtist(artistId, { limit: 30 }));
  await job.step("metrics", async () => undefined);
  await job.done({ posts: res?.postCount ?? 0, metrics: res?.metricCount ?? 0, failures: res?.failures ?? [] });
}

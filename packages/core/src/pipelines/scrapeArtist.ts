/**
 * scrape.artist: fresh posts + metrics for one artist (daily and on demand).
 * mode "screenshot": Claude reads the numbers from an uploaded image (source: screenshot).
 */
import { eq } from "drizzle-orm";
import { agents } from "../agents";
import type { Platform } from "../contracts";
import { db } from "../db/client";
import { artists } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { mediaFile } from "../services/media";
import { ingestArtist, saveMetrics } from "./ingest";

const PLATFORMS: Platform[] = ["tiktok", "instagram", "youtube", "spotify", "facebook"];
const METRIC_NAMES: Record<string, string> = {
  followers: "followers",
  subscribers: "subscribers",
  "monthly listeners": "monthly_listeners",
  monthly_listeners: "monthly_listeners",
  streams: "streams",
  views: "views_7d",
};

export async function scrapeArtist(job: JobRun) {
  const input = job.input<{ artistId?: string; mode?: "scrape" | "screenshot"; mediaId?: string }>();
  const artistId = input.artistId ?? job.row.artistId;
  if (!artistId) throw new JobFailure("no_artist", "No artist for this job.");
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!artist) throw new JobFailure("no_artist", "We couldn't find this artist.");

  if (input.mode === "screenshot" && input.mediaId) {
    const file = await mediaFile(artistId, input.mediaId);
    const read = await job.step("posts", () => agents.readScreenshot({ artistId }, { imagePath: file.abs }), { label: "Reading your screenshot" });
    if (!read?.readable) throw new JobFailure("unreadable", "We couldn't read numbers from that screenshot. Try a sharper one.");
    const platform = PLATFORMS.find((p) => p === read.platform.toLowerCase()) ?? null;
    if (!platform) throw new JobFailure("unknown_platform", "We couldn't tell which app that screenshot is from.");
    const now = new Date();
    const rows = read.metrics
      .map((m) => ({ name: METRIC_NAMES[m.name.toLowerCase()], m }))
      .filter((x): x is { name: string; m: (typeof read.metrics)[number] } => Boolean(x.name))
      .map(({ name, m }) => ({ platform, metric: name, subject: m.subject, value: m.value, source: "screenshot" as const, capturedAt: now }));
    await job.step("metrics", () => saveMetrics(artistId, rows));
    await job.done({ metrics: rows.length });
    return;
  }

  const res = await job.step("posts", () => ingestArtist(artistId, { limit: 30 }));
  await job.step("metrics", async () => undefined);
  await job.done({ posts: res?.postCount ?? 0, metrics: res?.metricCount ?? 0, failures: res?.failures ?? [] });
}

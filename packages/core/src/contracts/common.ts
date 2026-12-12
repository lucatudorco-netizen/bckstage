import { z } from "zod";

/**
 * Shared building blocks for every contract.
 * This folder is the contract between Track A (UI) and Track B (API):
 * additive, optional fields are fine; breaking changes need both people.
 */

// ---------- Dates ----------

/** Calendar date, `YYYY-MM-DD`. */
export const IsoDate = z.iso.date();
/** Moment in time, ISO 8601 with offset, e.g. `2026-12-12T09:30:00+02:00`. */
export const IsoDateTime = z.iso.datetime({ offset: true });
/** Local time of day, `HH:MM` (24h). */
export const TimeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

// ---------- Platforms and sources ----------

export const Platform = z.enum(["tiktok", "instagram", "youtube", "spotify", "facebook"]);
export type Platform = z.infer<typeof Platform>;

/** Platforms we can publish to through the posting provider (Zernio). */
export const PublishPlatform = z.enum(["tiktok", "instagram", "youtube", "facebook"]);
export type PublishPlatform = z.infer<typeof PublishPlatform>;

/** Where a number came from. `demo` is shown in the UI as "Simulated". */
export const Source = z.enum([
  "tiktok_scrape",
  "instagram_scrape",
  "instagram_api",
  "youtube_api",
  "spotify_scrape",
  "chartmetric",
  "posting_provider",
  "screenshot",
  "manual",
  "demo",
]);
export type Source = z.infer<typeof Source>;

/** Every number shown in the app carries its source and date (non-negotiable #2). */
export const Metric = z.object({
  value: z.number(),
  /** Change over the last 7 days, as a fraction (0.18 = +18%). Null when unknown. */
  delta7d: z.number().nullable().optional(),
  source: Source,
  capturedAt: IsoDateTime,
});
export type Metric = z.infer<typeof Metric>;

/** A point the agents or the UI cite as evidence: "studio posts avg 2.1× views". */
export const DataRef = z.object({
  type: z.enum(["post", "metric", "release", "answer", "trend"]),
  id: z.string(),
  label: z.string(),
  /** Where the number behind this ref comes from, and when (additive; filled for posts and metrics). */
  source: Source.optional(),
  capturedAt: IsoDateTime.optional(),
});
export type DataRef = z.infer<typeof DataRef>;

// ---------- Errors ----------

/** Every error response: `{ error: { code, message } }`. `message` is safe to show to the user. */
export const ApiErrorBody = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBody>;

// ---------- Jobs (long work runs in the worker; the UI polls GET /api/jobs/:id) ----------

export const JobType = z.enum([
  "persona.build",
  "timeline.generate",
  "caption.generate",
  "video.edit",
  "post.publish",
  "cover.generate",
  "scrape.artist",
  "analytics.daily",
  "reminders.tick",
  "archive.import",
  "refresh.generate",
]);
export type JobType = z.infer<typeof JobType>;

export const JobStatus = z.enum(["queued", "running", "needs_input", "done", "failed"]);
export type JobStatus = z.infer<typeof JobStatus>;

export const JobStepStatus = z.enum(["pending", "running", "done", "failed", "skipped"]);
export type JobStepStatus = z.infer<typeof JobStepStatus>;

export const JobStep = z.object({
  key: z.string(),
  /** Shown to the artist as-is, e.g. "Reading your 34 TikTok posts". */
  label: z.string(),
  status: JobStepStatus,
});
export type JobStep = z.infer<typeof JobStep>;

export const Job = z.object({
  id: z.string(),
  type: JobType,
  status: JobStatus,
  steps: z.array(JobStep),
  progress: z.number().int().min(0).max(100),
  /** Job-specific output, e.g. `{ mediaIds }` for shorts or `{ timelineId }`. */
  result: z.record(z.string(), z.unknown()).optional(),
  error: z.object({ code: z.string(), message: z.string() }).optional(),
});
export type Job = z.infer<typeof Job>;

/** What every endpoint that starts long work answers. */
export const JobAccepted = z.object({ jobId: z.string() });
export type JobAccepted = z.infer<typeof JobAccepted>;

export const Ok = z.object({ ok: z.literal(true) });
export type Ok = z.infer<typeof Ok>;

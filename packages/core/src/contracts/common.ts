/** Shared Zod types. DataRef ties every claim and number to its source and capture date. */
import { z } from "zod";

export const IsoDate = z.iso.date();
export const IsoDateTime = z.iso.datetime({ offset: true });
export const TimeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const Platform = z.enum(["tiktok", "instagram", "youtube", "spotify", "facebook"]);
export type Platform = z.infer<typeof Platform>;

export const PublishPlatform = z.enum(["tiktok", "instagram", "youtube", "facebook"]);
export type PublishPlatform = z.infer<typeof PublishPlatform>;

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

export const Metric = z.object({
  value: z.number(),
  delta7d: z.number().nullable().optional(),
  source: Source,
  capturedAt: IsoDateTime,
});
export type Metric = z.infer<typeof Metric>;

export const DataRef = z.object({
  type: z.enum(["post", "metric", "release", "answer", "trend"]),
  id: z.string(),
  label: z.string(),
  source: Source.optional(),
  capturedAt: IsoDateTime.optional(),
});
export type DataRef = z.infer<typeof DataRef>;

export const ApiErrorBody = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBody>;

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
  "media.understand",
  "clip.make",
]);
export type JobType = z.infer<typeof JobType>;

export const JobStatus = z.enum(["queued", "running", "needs_input", "done", "failed"]);
export type JobStatus = z.infer<typeof JobStatus>;

export const JobStepStatus = z.enum(["pending", "running", "done", "failed", "skipped"]);
export type JobStepStatus = z.infer<typeof JobStepStatus>;

export const JobStep = z.object({
  key: z.string(),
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
  result: z.record(z.string(), z.unknown()).optional(),
  error: z.object({ code: z.string(), message: z.string() }).optional(),
});
export type Job = z.infer<typeof Job>;

export const JobAccepted = z.object({ jobId: z.string() });
export type JobAccepted = z.infer<typeof JobAccepted>;

export const Ok = z.object({ ok: z.literal(true) });
export type Ok = z.infer<typeof Ok>;

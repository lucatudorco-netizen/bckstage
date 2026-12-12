import { eq } from "drizzle-orm";
import type { Job, JobStep, JobType } from "../contracts";
import { db } from "../db/client";
import { jobs } from "../db/schema";
import { enqueue } from "../jobs/queue";
import { notFound } from "./errors";
import type { Viewer } from "./viewer";

export async function startJob(args: {
  type: JobType;
  steps: JobStep[];
  input?: Record<string, unknown>;
  artistId?: string | null;
  timelineId?: string | null;
}): Promise<string> {
  const [row] = await db
    .insert(jobs)
    .values({
      type: args.type,
      steps: args.steps,
      input: args.input ?? {},
      artistId: args.artistId ?? null,
      timelineId: args.timelineId ?? null,
    })
    .returning({ id: jobs.id });
  await enqueue(args.type, row!.id);
  return row!.id;
}

/** A job the worker lost (crash, deploy, pg-boss expiry at 30 min) must not spin forever in the UI. */
const STALE_MS = 35 * 60_000;
function settleStale(r: typeof jobs.$inferSelect): typeof jobs.$inferSelect {
  if ((r.status === "running" || r.status === "queued") && Date.now() - r.updatedAt.getTime() > STALE_MS) {
    return {
      ...r,
      status: "failed",
      steps: r.steps.map((s) => (s.status === "running" ? { ...s, status: "failed" as const } : s)),
      error: { code: "expired", message: "A durat prea mult și s-a oprit. Încearcă din nou." },
    };
  }
  return r;
}

const toJob = (raw: typeof jobs.$inferSelect): Job => {
  const r = settleStale(raw);
  return {
  id: r.id,
  type: r.type,
  status: r.status,
  steps: r.steps,
  progress: r.progress,
  ...(r.result ? { result: r.result } : {}),
  ...(r.error ? { error: r.error } : {}),
  };
};

export async function getJob(viewer: Viewer, id: string): Promise<Job> {
  const [r] = await db.select().from(jobs).where(eq(jobs.id, id));
  // A job is visible to the artist it belongs to (system jobs have no artist).
  if (!r || (r.artistId && r.artistId !== viewer.artistId)) throw notFound("job");
  return toJob(r);
}

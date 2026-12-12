/**
 * Progress helper for job handlers: marks steps running/done, keeps
 * `progress` in sync and settles the job. The UI polls GET /api/jobs/:id.
 */
import { eq } from "drizzle-orm";
import type { JobStep, JobType } from "../contracts";
import { db } from "../db/client";
import { jobs } from "../db/schema";

export class JobFailure extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export type JobRow = typeof jobs.$inferSelect;

export class JobRun {
  private steps: JobStep[];

  constructor(readonly row: JobRow) {
    this.steps = row.steps.map((s) => ({ ...s }));
  }

  static async load(jobId: string) {
    const [row] = await db.select().from(jobs).where(eq(jobs.id, jobId));
    if (!row) throw new Error(`job ${jobId} not found`);
    return new JobRun(row);
  }

  get id() {
    return this.row.id;
  }
  get type(): JobType {
    return this.row.type;
  }
  input<T = Record<string, unknown>>() {
    return this.row.input as T;
  }

  private progress() {
    if (!this.steps.length) return 0;
    const done = this.steps.filter((s) => s.status === "done" || s.status === "skipped").length;
    return Math.round((done / this.steps.length) * 100);
  }

  private async save(patch: Partial<typeof jobs.$inferInsert> = {}) {
    await db
      .update(jobs)
      .set({ steps: this.steps, progress: this.progress(), ...patch })
      .where(eq(jobs.id, this.row.id));
  }

  async start() {
    await this.save({ status: "running" });
  }

  isDone(key: string) {
    return this.steps.find((s) => s.key === key)?.status === "done";
  }

  /** Runs one step: running → done (or failed). Skips steps already done (resumed pipelines). */
  async step<T>(key: string, fn: () => Promise<T>, opts: { label?: string; force?: boolean } = {}): Promise<T | undefined> {
    const s = this.steps.find((x) => x.key === key);
    if (!s) return fn();
    if (s.status === "done" && !opts.force) return undefined;
    s.status = "running";
    if (opts.label) s.label = opts.label;
    await this.save({ status: "running" });
    try {
      const out = await fn();
      s.status = "done";
      await this.save();
      return out;
    } catch (err) {
      s.status = "failed";
      await this.save();
      throw err;
    }
  }

  async setLabel(key: string, label: string) {
    const s = this.steps.find((x) => x.key === key);
    if (s) s.label = label;
    await this.save();
  }

  async skip(key: string) {
    const s = this.steps.find((x) => x.key === key);
    if (s && s.status !== "done") s.status = "skipped";
    await this.save();
  }

  async setStepStatus(key: string, status: JobStep["status"]) {
    const s = this.steps.find((x) => x.key === key);
    if (s) s.status = status;
    await this.save();
  }

  async needsInput(result: Record<string, unknown>) {
    await this.save({ status: "needs_input", result });
  }

  async done(result: Record<string, unknown> = {}) {
    for (const s of this.steps) if (s.status === "pending" || s.status === "running") s.status = "done";
    await this.save({ status: "done", progress: 100, result });
  }

  async fail(err: unknown) {
    const failure =
      err instanceof JobFailure
        ? { code: err.code, message: err.message }
        : { code: "job_failed", message: userMessage(err) };
    for (const s of this.steps) if (s.status === "running") s.status = "failed";
    await this.save({ status: "failed", error: failure });
  }
}

/** Errors from agents/integrations may carry a user-safe message; otherwise a generic one. */
function userMessage(err: unknown) {
  if (err && typeof err === "object" && "userMessage" in err && typeof err.userMessage === "string") return err.userMessage;
  return "Something went wrong while working on this. Try again in a moment.";
}

/** Demo pacing so progress screens move like the real thing. */
export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

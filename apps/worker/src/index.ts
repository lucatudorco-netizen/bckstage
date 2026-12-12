/**
 * Backstage worker: runs every job from pg-boss with its handler and keeps
 * progress in the `jobs` table. Crons: analytics.daily 06:00 and
 * reminders.tick every 15 min, both Europe/Bucharest.
 */
import { JobType } from "@bckstage/core/contracts";
import { db } from "@bckstage/core/db";
import { jobs } from "@bckstage/core/db/schema";
import { getBoss, JobRun, QUEUES, stepsFor, stopBoss } from "@bckstage/core/jobs";
import { handlers } from "@bckstage/core/pipelines";

const TZ = "Europe/Bucharest";
// Long jobs (video, publish polling) run alone; short ones can overlap.
const CONCURRENCY: Partial<Record<JobType, number>> = { "video.edit": 1, "archive.import": 1, "refresh.generate": 1, "cover.generate": 1, "analytics.daily": 1, "reminders.tick": 1 };

async function runJob(type: JobType, jobId: string | undefined) {
  // Cron messages carry no jobId: create the row here (without re-enqueueing).
  let id = jobId;
  if (!id) {
    const [row] = await db.insert(jobs).values({ type, steps: stepsFor(type) }).returning({ id: jobs.id });
    id = row!.id;
  }
  const run = await JobRun.load(id);
  const started = Date.now();
  try {
    await run.start();
    await handlers[type](run);
    console.log(`[worker] ${type} ${id} finished in ${Date.now() - started} ms`);
  } catch (err) {
    console.error(`[worker] ${type} ${id} failed:`, err instanceof Error ? err.message : err);
    await run.fail(err);
  }
}

async function main() {
  const boss = await getBoss();
  for (const type of QUEUES) {
    await boss.work<{ jobId?: string }>(
      type,
      { batchSize: 1, localConcurrency: CONCURRENCY[type] ?? 3, pollingIntervalSeconds: 1 },
      async ([job]) => {
        if (job) await runJob(type, job.data?.jobId);
      },
    );
  }
  await boss.schedule("analytics.daily", "0 6 * * *", null, { tz: TZ });
  await boss.schedule("reminders.tick", "*/15 * * * *", null, { tz: TZ });
  console.log(`[worker] Backstage worker started: ${QUEUES.length} queues, crons in ${TZ}`);
}

const shutdown = async () => {
  console.log("[worker] stopping…");
  await stopBoss();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch((err) => {
  console.error("[worker] failed to start", err);
  process.exit(1);
});

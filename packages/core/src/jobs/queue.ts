/**
 * pg-boss 12 on the same Postgres. The API only sends; the worker also works.
 * Progress lives in our own `jobs` table (pg-boss has no progress field).
 * Every queue is created on boot (send/schedule throw on a missing queue).
 */
import { PgBoss } from "pg-boss";
import { JobType } from "../contracts";

export const QUEUES = JobType.options;

let boss: PgBoss | null = null;
let starting: Promise<PgBoss> | null = null;

export function getBoss(): Promise<PgBoss> {
  if (boss) return Promise.resolve(boss);
  starting ??= (async () => {
    const b = new PgBoss({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/bckstage" });
    b.on("error", (err) => console.error("[queue] pg-boss error", err));
    await b.start();
    for (const name of QUEUES) await b.createQueue(name);
    boss = b;
    return b;
  })();
  return starting;
}

/** Puts a job (already inserted in `jobs`) on its queue. */
export async function enqueue(type: JobType, jobId: string) {
  const b = await getBoss();
  // Long jobs (video, covers) may take minutes; retries are handled by our handlers, not pg-boss.
  await b.send(type, { jobId }, { retryLimit: 0, expireInSeconds: 30 * 60 });
}

export async function stopBoss() {
  if (boss) await boss.stop({ graceful: true });
  boss = null;
  starting = null;
}

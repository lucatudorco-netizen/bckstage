import { JobFailure, type JobRun } from "../jobs/run";

export async function clipMake(_job: JobRun) {
  throw new JobFailure("not_ready", "Încă nu pot face clipul. Revino în câteva minute.");
}

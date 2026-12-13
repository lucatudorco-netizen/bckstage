import type { JobRun } from "../jobs/run";
import { understandMedia } from "./mediaUnderstand";

export async function mediaUnderstandJob(job: JobRun) {
  const { artistId, mediaId } = job.input<{ artistId: string; mediaId: string }>();
  const ok = await job.step("read", () => understandMedia(artistId, mediaId));
  await job.done({ mediaId, understood: ok });
}

import type { JobType } from "../contracts";
import type { JobRun } from "../jobs/run";
import { analyticsDaily } from "./analyticsDaily";
import { captionGenerate } from "./captionGenerate";
import { personaBuild } from "./personaBuild";
import { postPublish } from "./postPublish";
import { remindersTick } from "./remindersTick";
import { scrapeArtist } from "./scrapeArtist";
import { timelineGenerate } from "./timelineGenerate";
import { videoEdit } from "./videoEdit";

import { archiveImport } from "./archiveImport";
import { refreshGenerate } from "./refreshGenerate";
import { mediaUnderstandJob } from "./mediaUnderstandJob";
import { clipMake } from "./clipMake";
import { JobFailure, type JobRun as Run } from "../jobs/run";

/** Cover left the app (13 Dec); the job type stays in the contract for old rows. */
const coverRemoved = async (_job: Run) => {
  throw new JobFailure("removed", "Coperta nu mai e în aplicație.");
};

export const handlers: Record<JobType, (job: JobRun) => Promise<void>> = {
  "persona.build": personaBuild,
  "timeline.generate": timelineGenerate,
  "caption.generate": captionGenerate,
  "video.edit": videoEdit,
  "post.publish": postPublish,
  "cover.generate": coverRemoved,
  "scrape.artist": scrapeArtist,
  "analytics.daily": analyticsDaily,
  "reminders.tick": remindersTick,
  "archive.import": archiveImport,
  "refresh.generate": refreshGenerate,
  "media.understand": mediaUnderstandJob,
  "clip.make": clipMake,
};

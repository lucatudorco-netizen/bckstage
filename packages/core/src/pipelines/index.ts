import type { JobType } from "../contracts";
import type { JobRun } from "../jobs/run";
import { analyticsDaily } from "./analyticsDaily";
import { captionGenerate } from "./captionGenerate";
import { coverGenerate } from "./coverGenerate";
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

export const handlers: Record<JobType, (job: JobRun) => Promise<void>> = {
  "persona.build": personaBuild,
  "timeline.generate": timelineGenerate,
  "caption.generate": captionGenerate,
  "video.edit": videoEdit,
  "post.publish": postPublish,
  "cover.generate": coverGenerate,
  "scrape.artist": scrapeArtist,
  "analytics.daily": analyticsDaily,
  "reminders.tick": remindersTick,
  "archive.import": archiveImport,
  "refresh.generate": refreshGenerate,
  "media.understand": mediaUnderstandJob,
  "clip.make": clipMake,
};

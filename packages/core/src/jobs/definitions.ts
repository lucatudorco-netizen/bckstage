/**
 * Steps of every job, shown to the artist as-is while the UI polls
 * GET /api/jobs/:id. The simulated handlers (chunk 5) and the real ones
 * (Track B) go through exactly these keys, in this order.
 */
import type { JobStep, JobType, PublishPlatform } from "../contracts";
import { platformName } from "../services/metrics";

type StepDef = { key: string; label: string };

const STEPS: Record<JobType, StepDef[]> = {
  "persona.build": [
    { key: "connect", label: "Connecting to your accounts" },
    { key: "read", label: "Reading your posts" },
    { key: "stats", label: "Working out what works for you" },
    { key: "persona", label: "Writing your rider" },
    { key: "check", label: "Double-checking it against your data" },
  ],
  "timeline.generate": [
    { key: "brief", label: "Reading your rider and your goal" },
    { key: "ideas", label: "Collecting ideas from your own best posts" },
    { key: "plan", label: "Placing posts on your calendar" },
    { key: "critic", label: "Checking every post fits you" },
    { key: "ready", label: "Your plan is ready" },
  ],
  "caption.generate": [
    { key: "frames", label: "Looking at your video" },
    { key: "caption", label: "Writing the caption in your voice" },
    { key: "critic", label: "Checking it sounds like you" },
  ],
  "video.edit": [
    { key: "prepare", label: "Preparing your video" },
    { key: "render", label: "Cutting and cropping" },
    { key: "save", label: "Saving the new version" },
  ],
  "cover.generate": [
    { key: "brief", label: "Turning your mood into a brief" },
    { key: "render", label: "Painting 4 covers" },
    { key: "save", label: "Saving them to your library" },
  ],
  "post.publish": [],
  "scrape.artist": [
    { key: "posts", label: "Fetching your latest posts" },
    { key: "metrics", label: "Updating your numbers" },
  ],
  "analytics.daily": [
    { key: "snapshots", label: "Taking today's snapshots" },
    { key: "trends", label: "Checking trends and breakouts" },
    { key: "insights", label: "Writing today's recommendation" },
  ],
  "reminders.tick": [{ key: "reminders", label: "Sending reminders" }],
  "archive.import": [
    { key: "list", label: "Listing the videos on your accounts" },
    { key: "download", label: "Saving them to your archive" },
    { key: "done", label: "Your archive is ready" },
  ],
  "refresh.generate": [
    { key: "pick", label: "Picking the best moments from your archive" },
    { key: "render", label: "Cutting new vertical clips" },
    { key: "save", label: "Saving them to your library" },
  ],
};

export function stepsFor(type: JobType, opts: { platforms?: PublishPlatform[]; postCount?: number } = {}): JobStep[] {
  if (type === "post.publish") {
    return (opts.platforms ?? []).map((p) => ({ key: p, label: `Posting to ${platformName(p)}`, status: "pending" }));
  }
  return STEPS[type].map((s) => ({
    ...s,
    label: s.key === "read" && opts.postCount ? `Reading your ${opts.postCount} posts` : s.label,
    status: "pending",
  }));
}

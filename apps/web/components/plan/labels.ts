import type { TimelineType } from "@bckstage/core/contracts";
import { relativeDay } from "@/lib/format";

/** Plan types as the artist reads them, in the wizard and the summary. */
export const PLAN_TYPES: { value: TimelineType; label: string; hint: string }[] = [
  { value: "release_campaign", label: "Release campaign", hint: "Build up to a single or album, then keep it going" },
  { value: "always_on", label: "Always on", hint: "A steady rhythm of posts between releases" },
  { value: "tour", label: "Show or tour", hint: "Bring people to your next gigs" },
  { value: "milestone_push", label: "Milestone push", hint: "Push one number over the line" },
];

export const planTypeLabel = (t: TimelineType) => PLAN_TYPES.find((p) => p.value === t)?.label ?? t;

/** Starting points for the goal field. The artist edits them freely. */
export const GOAL_SUGGESTIONS: Record<TimelineType, string[]> = {
  release_campaign: ["50K streams in the first month", "More pre-saves before release day", "Get it on editorial playlists"],
  always_on: ["Post twice a week without burning out", "Grow my TikTok followers", "Keep fans warm until the next release"],
  tour: ["Sell out the next show", "Get local fans to the gig", "Turn show clips into new listeners"],
  milestone_push: ["Pass 25K monthly listeners", "Reach 20K TikTok followers", "Get my best track to 100K streams"],
};

export const POST_COUNTS = [4, 6, 8, 12] as const;

/** Reasons the artist can tap when turning an idea down. Saved to their preferences. */
export const REJECT_REASONS = ["Not my style", "No footage", "Wrong timing", "Too much work"] as const;

const PLATFORM_NAMES: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", spotify: "Spotify", facebook: "Facebook" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Agent text says "tiktok" and "2026-12-31"; the artist reads "TikTok" and "31 Dec". */
export const namePlatforms = (text: string) =>
  text
    .replace(/\b(tiktok|instagram|youtube|spotify|facebook)\b/gi, (m) => PLATFORM_NAMES[m.toLowerCase()] ?? m)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+Z?)?\b/g, (m, _y, mo, d) => (MONTHS[Number(mo) - 1] ? `${Number(d)} ${MONTHS[Number(mo) - 1]}` : m));

/** "studio_snippet" → "Studio snippet". */
const FORMAT_NAMES: Record<string, string> = { bts: "Behind the scenes", pov: "POV", grwm: "GRWM", qa: "Q&A", ama: "Q&A" };

export function formatLabel(format: string): string {
  const known = FORMAT_NAMES[format.toLowerCase()];
  if (known) return known;
  const s = format.replace(/[_-]+/g, " ").replace(/\bbts\b/gi, "behind the scenes").trim();
  return s ? s[0]!.toUpperCase() + s.slice(1) : "Post";
}

const capitalize = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** "Today, 23:00", "In 3 days, 21:00", "Sat 26 Dec". */
export function whenLabel(date: string, time: string | null): string {
  const day = capitalize(relativeDay(date));
  return time ? `${day}, ${time}` : day;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;


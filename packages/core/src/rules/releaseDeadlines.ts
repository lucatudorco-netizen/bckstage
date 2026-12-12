import { addDays } from "../lib/dates";

/** Release checklist, counted back from release day R (plan/01-flow.md). */
export const RELEASE_DEADLINES = [
  { offset: -28, key: "distributor", title: "Send the track to your distributor" },
  { offset: -21, key: "announce", title: "Announce the date, pre-save link and first snippet" },
  { offset: -14, key: "pitch", title: "Spotify for Artists editorial pitch (7+ days before)" },
  { offset: -10, key: "canvas", title: "Upload Canvas and lyrics" },
  { offset: -7, key: "teaser", title: "Second snippet or teaser" },
  { offset: -1, key: "countdown", title: "Countdown post" },
  { offset: 0, key: "release", title: "Release post, Artist Pick and link in bio" },
  { offset: 3, key: "sustain-3", title: "Keep it going: first sustain post" },
  { offset: 7, key: "sustain-7", title: "Keep it going: don't drop the track while it grows" },
] as const;

export type ReleaseDeadline = { key: string; date: string; title: string; offset: number };

export function releaseDeadlines(releaseDate: string, releaseTitle: string): ReleaseDeadline[] {
  return RELEASE_DEADLINES.map((d) => ({
    key: d.key,
    offset: d.offset,
    date: addDays(releaseDate, d.offset),
    title: `${d.title} · ${releaseTitle}`,
  }));
}

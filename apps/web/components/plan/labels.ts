import type { TimelineType } from "@bckstage/core/contracts";
import { relativeDay } from "@/lib/format";

/** Plan types as the artist reads them, in the wizard and the summary. */
export const PLAN_TYPES: { value: TimelineType; label: string; hint: string }[] = [
  { value: "release_campaign", label: "Lansare", hint: "Pentru un single sau un album" },
  { value: "always_on", label: "Constant", hint: "Postări regulate între lansări" },
  { value: "tour", label: "Concert sau turneu", hint: "Adu lume la concerte" },
  { value: "milestone_push", label: "Un prag de atins", hint: "Treci o cifră anume" },
];

export const planTypeLabel = (t: TimelineType) => PLAN_TYPES.find((p) => p.value === t)?.label ?? t;

/** Starting points for the goal field. The artist edits them freely. */
export const GOAL_SUGGESTIONS: Record<TimelineType, string[]> = {
  release_campaign: ["50K stream-uri în prima lună", "Mai multe pre-save-uri până la lansare", "Să intre în playlist-uri editoriale"],
  always_on: ["Două postări pe săptămână, fără stres", "Mai mulți urmăritori pe TikTok", "Fanii să nu uite de mine până la lansare"],
  tour: ["Sală plină la următorul concert", "Fanii din oraș să vină la concert", "Ascultători noi din clipurile de la concert"],
  milestone_push: ["Peste 25K ascultători lunari", "20K urmăritori pe TikTok", "Cea mai bună piesă la 100K stream-uri"],
};

export const POST_COUNTS = [4, 6, 8, 12] as const;

/** Reasons the artist can tap when turning an idea down. Saved to their preferences. */
export const REJECT_REASONS = ["Nu e stilul meu", "N-am material", "Nu e momentul", "Prea multă muncă"] as const;

const PLATFORM_NAMES: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", spotify: "Spotify", facebook: "Facebook" };

const MONTHS = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sept.", "oct.", "nov.", "dec."];

/** Agent text says "tiktok" and "2026-12-31"; the artist reads "TikTok" and "31 dec.". */
export const namePlatforms = (text: string) =>
  text
    .replace(/\b(tiktok|instagram|youtube|spotify|facebook)\b/gi, (m) => PLATFORM_NAMES[m.toLowerCase()] ?? m)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+Z?)?\b/g, (m, _y, mo, d) => (MONTHS[Number(mo) - 1] ? `${Number(d)} ${MONTHS[Number(mo) - 1]}` : m));

/** Known format slugs in Romanian; unknown ones are humanized ("studio_snippet" → "Studio snippet"). */
const FORMAT_NAMES: Record<string, string> = {
  bts: "Din culise",
  pov: "POV",
  grwm: "GRWM",
  qa: "Q&A",
  ama: "Q&A",
  studio_snippet: "Fragment din studio",
  fan_talk: "Vorbă cu fanii",
  song_story: "Povestea piesei",
  acoustic: "Acustic",
  concert: "Concert",
  skit: "Scenetă",
  night_drive: "Drum de noapte",
  live_crew: "Live cu echipa",
  guitar_outdoors: "Chitară afară",
  release_promo: "Promo lansare",
  music_video: "Videoclip",
  lyric: "Versuri",
  lyric_video: "Clip cu versuri",
  live_session: "Sesiune live",
  lip_sync: "Lip-sync",
  fit_check: "Ținută",
  dark_visual: "Vizual întunecat",
  dance_challenge: "Dans pe trend",
  dance: "Dans",
  teaser: "Teaser",
  countdown: "Numărătoare inversă",
  snippet: "Fragment",
};

export function formatLabel(format: string): string {
  const known = FORMAT_NAMES[format.toLowerCase()];
  if (known) return known;
  const s = format.replace(/[_-]+/g, " ").replace(/\bbts\b/gi, "din culise").trim();
  return s ? s[0]!.toUpperCase() + s.slice(1) : "Postare";
}

const capitalize = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** "Azi, 23:00", "În 3 zile, 21:00", "sâm. 26 dec.". */
export function whenLabel(date: string, time: string | null): string {
  const day = capitalize(relativeDay(date));
  return time ? `${day}, ${time}` : day;
}

/** Romanian count: "1 postare", "3 postări", "20 de postări" (20+ takes "de", except 1–19 in the last two digits). */
export const plural = (n: number, one: string, many: string) => {
  if (n === 1) return `${n} ${one}`;
  const rest = Math.abs(n) % 100;
  return `${n} ${n !== 0 && (rest === 0 || rest >= 20) ? "de " : ""}${many}`;
};


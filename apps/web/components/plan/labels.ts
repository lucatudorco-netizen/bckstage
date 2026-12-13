import type { TimelineType } from "@bckstage/core/contracts";
import { relativeDay } from "@/lib/format";

export const PLAN_TYPES: { value: TimelineType; label: string; hint: string }[] = [
  { value: "release_campaign", label: "Lansare", hint: "Pentru un single sau un album" },
  { value: "always_on", label: "Constant", hint: "Postări regulate între lansări" },
  { value: "tour", label: "Concert sau turneu", hint: "Adu lume la concerte" },
  { value: "milestone_push", label: "Un prag de atins", hint: "Treci o cifră anume" },
];

export const planTypeLabel = (t: TimelineType) => PLAN_TYPES.find((p) => p.value === t)?.label ?? t;

export const GOAL_SUGGESTIONS: Record<TimelineType, string[]> = {
  release_campaign: ["Cât mai multe stream-uri în prima lună", "Mai multe pre-save-uri până la lansare", "Să intre în playlist-uri editoriale"],
  always_on: ["Două postări pe săptămână, fără stres", "Mai mulți urmăritori pe TikTok", "Fanii să nu uite de mine până la lansare"],
  tour: ["Sală plină la următorul concert", "Fanii din oraș să vină la concert", "Ascultători noi din clipurile de la concert"],
  milestone_push: ["Mai mulți ascultători lunari pe Spotify", "Mai mulți urmăritori pe TikTok", "Mai multe vizualizări pe YouTube"],
};

export const POST_COUNTS = [4, 6, 8, 12] as const;

export const REJECT_REASONS = ["Nu e stilul meu", "N-am material", "Nu e momentul", "Prea multă muncă"] as const;

const PLATFORM_NAMES: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", spotify: "Spotify", facebook: "Facebook" };

const MONTHS = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sept.", "oct.", "nov.", "dec."];

export const namePlatforms = (text: string) =>
  text
    .replace(/\b(tiktok|instagram|youtube|spotify|facebook)\b/gi, (m) => PLATFORM_NAMES[m.toLowerCase()] ?? m)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+Z?)?\b/g, (m, _y, mo, d) => (MONTHS[Number(mo) - 1] ? `${Number(d)} ${MONTHS[Number(mo) - 1]}` : m));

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
  announcement: "Anunț",
  giveaway: "Concurs",
  other: "Altceva",
  storytime: "Poveste",
  trend_sound: "Sunet de trend",
  podcast: "Podcast",
  interview: "Interviu",
  collab: "Colaborare",
  rehearsal: "Repetiție",
  behind_the_scenes: "Din culise",
  meme: "Meme",
  photo: "Poză",
  carousel: "Carusel",
};

export function formatLabel(format: string): string {
  const known = FORMAT_NAMES[format.toLowerCase()];
  if (known) return known;
  const s = format.replace(/[_-]+/g, " ").replace(/\bbts\b/gi, "din culise").trim();
  return s ? s[0]!.toUpperCase() + s.slice(1) : "Postare";
}

const capitalize = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

export function whenLabel(date: string, time: string | null): string {
  const day = capitalize(relativeDay(date));
  return time ? `${day}, ${time}` : day;
}

export const plural = (n: number, one: string, many: string) => {
  if (n === 1) return `${n} ${one}`;
  const rest = Math.abs(n) % 100;
  return `${n} ${n !== 0 && (rest === 0 || rest >= 20) ? "de " : ""}${many}`;
};


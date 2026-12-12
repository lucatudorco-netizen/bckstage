/**
 * Trends go through the artist's rider before we show them (B7): drop what the
 * artist won't do, and say why the rest fits. Plain code, no LLM.
 */
import type { PersonaSheet } from "../contracts";
import { bannedFormatsIn, pillarAllows } from "../agents/policy";

type TrendLike = { kind: "sound" | "hashtag" | "breakout_artist"; name: string; genre: string | null };
type Pref = { kind: string; value: string };

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9ăâîșțşţ]+/i).filter((w) => w.length > 3);
const overlaps = (a: string, b: string) => {
  const wb = new Set(words(b));
  return words(a).some((w) => wb.has(w));
};
/** Positive match for pillars: also finds "acoustic" inside "#acousticversion". */
const mentions = (trendName: string, pillar: string) => {
  const flat = trendName.toLowerCase().replace(/[^a-z0-9ăâîșțşţ]/gi, "");
  return overlaps(trendName, pillar) || words(pillar).some((w) => w.length > 4 && flat.includes(w));
};
const rejectsTrendSounds = (texts: string[]) => texts.some((t) => /trend(ing)?\s*(sound|audio)s?|viral (sound|audio)/i.test(t));

/** null = drop it; otherwise the "fits because" line. */
export function trendFit(trend: TrendLike, persona: Pick<PersonaSheet, "contentPillars" | "neverDoes" | "genre"> | null, prefs: Pref[], artistGenre: string): string | null {
  const limits = [...(persona?.neverDoes.map((n) => n.item) ?? []), ...prefs.filter((p) => p.kind === "rejected_format").map((p) => p.value)];

  if (trend.kind === "sound" && rejectsTrendSounds(limits)) return null;
  for (const banned of bannedFormatsIn(trend.name)) {
    if (!persona || !pillarAllows(banned, persona)) return null;
  }
  if (limits.some((l) => overlaps(trend.name, l))) return null;

  const pillar = persona?.contentPillars.find((p) => mentions(trend.name, p.name));
  if (trend.kind === "breakout_artist") {
    return `Breaking out in ${trend.genre ?? artistGenre} right now. Worth a look for collabs or what their fans respond to.`;
  }
  if (pillar) return `Matches your “${pillar.name}” posts. Use it with your own track on top.`;
  const genre = trend.genre ?? persona?.genre ?? null;
  if (genre && genre.toLowerCase() === artistGenre.toLowerCase()) {
    return `Growing in ${genre} this week. Only worth it with your own track on top.`;
  }
  return "Growing across genres this week. Only worth it if it fits a format you already do.";
}

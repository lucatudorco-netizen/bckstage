/**
 * Trends go through the artist's rider before we show them (B7): drop what the
 * artist won't do, and say why the rest fits. Plain code, no LLM.
 */
import type { PersonaSheet } from "../contracts";
import { bannedFormatsIn, pillarAllows, pillarKey } from "../agents/policy";

type TrendLike = { kind: string; name: string; genre: string | null };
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
const rejectsTrendSounds = (texts: string[]) => texts.some((t) => /trend(ing)?\s*(sound|audio)s?|viral (sound|audio)|sunet\S*\s+(de |din |la )?trend|sunet\S* viral/i.test(t));

/** null = drop it; otherwise the "fits because" line. */
export function trendFit(trend: TrendLike, persona: Pick<PersonaSheet, "contentPillars" | "neverDoes" | "genre"> | null, prefs: Pref[], artistGenre: string): string | null {
  const limits = [...(persona?.neverDoes.map((n) => n.item) ?? []), ...prefs.filter((p) => p.kind === "rejected_format").map((p) => p.value)];

  if (trend.kind === "sound" && rejectsTrendSounds(limits)) return null;
  for (const banned of bannedFormatsIn(trend.name)) {
    if (!persona || !pillarAllows(banned, persona)) return null;
  }
  if (limits.some((l) => overlaps(trend.name, l))) return null;

  // By name or by format key (Romanian pillar names still match "#acousticversion" through "acoustic").
  const pillar = persona?.contentPillars.find((p) => mentions(trend.name, p.name) || mentions(trend.name, pillarKey(p).replace(/[_-]+/g, " ")));
  if (trend.kind === "breakout_artist") {
    return `Crește rapid în ${trend.genre ?? artistGenre} acum. Merită văzut pentru colaborări sau ce le place fanilor.`;
  }
  if (pillar) return `Se potrivește cu postările tale „${pillar.name}”. Folosește-l cu piesa ta.`;
  const genre = trend.genre ?? persona?.genre ?? null;
  if (genre && genre.toLowerCase() === artistGenre.toLowerCase()) {
    return `Crește în ${genre} săptămâna asta. Merită doar cu piesa ta peste.`;
  }
  return "Crește în mai multe genuri săptămâna asta. Merită doar dacă se potrivește cu ce faci deja.";
}

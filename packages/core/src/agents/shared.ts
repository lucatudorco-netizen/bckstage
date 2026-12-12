/**
 * Deterministic helpers shared by the live and demo agents: post-processing
 * that keeps every output honest (refs, shares, gaps, hashtags, mascot pose).
 */
import type { DataGap, MascotPose, PersonaDraft, PersonaSheet } from "../contracts";
import { daysBetween, weekdayRo } from "../lib/dates";
import { itemMatches, pillarKey, SPAM_HASHTAGS } from "./policy";
import type { RefIndex } from "./refs";
import type { AgentApi, ArtistStats } from "./types";

export type DailyInput = Parameters<AgentApi["dailyInsights"]>[1];

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Gap entry for something we couldn't read. */
export function gapFor(what: string): DataGap {
  return { what, impact: "N-o putem folosi în plan până n-o avem", fix: "Conectează contul ca s-o citim automat" };
}

/**
 * Makes a persona honest against the input: refs must exist, pillar shares
 * come from the code-computed stats, top posts must be real posts, and
 * everything under `missing` shows up as a data gap.
 */
export function sanitizePersona<P extends PersonaDraft | PersonaSheet>(persona: P, stats: ArtistStats, index: RefIndex): P {
  const postIds = new Set(stats.posts.map((p) => p.id));
  const formats = new Map(stats.formats.map((f) => [f.format, f]));
  const gaps = [...persona.dataGaps];
  for (const m of stats.missing) {
    if (!gaps.some((g) => g.what.toLowerCase().includes(m.toLowerCase()) || m.toLowerCase().includes(g.what.toLowerCase()))) gaps.push(gapFor(m));
  }
  return {
    ...persona,
    contentPillars: persona.contentPillars.map((p) => {
      const f = formats.get(pillarKey(p));
      return { ...p, share: f ? round2(f.share) : round2(Math.min(1, Math.max(0, p.share))), evidence: index.clean(p.evidence) };
    }),
    topPosts: postIds.size ? persona.topPosts.filter((t) => postIds.has(t.postId)) : persona.topPosts,
    // The artist reads the day: always a Romanian weekday ("sâmbătă").
    bestTimes: persona.bestTimes.map((b) => ({ ...b, day: weekdayRo(b.day), evidence: index.clean(b.evidence) })),
    dataGaps: gaps,
  };
}

/** Normalises hashtags: "#" prefix, no spaces, no spam tags, no duplicates, at most `max`. */
export function cleanHashtags(tags: string[], max = 4): string[] {
  const out: string[] = [];
  for (const raw of tags) {
    const t = `#${raw.replace(/^#+/, "").replace(/\s+/g, "")}`;
    if (t.length < 2 || SPAM_HASHTAGS.test(t) || out.some((o) => o.toLowerCase() === t.toLowerCase())) continue;
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

/** The mascot's pose follows the situation, not the model's mood (plan/07 §5). */
export function poseFor(input: DailyInput): MascotPose {
  if (input.missedYesterday) return "worried";
  if (input.nextDeadline && daysBetween(input.today, input.nextDeadline.date) <= 3) return "nudge";
  if (input.todayPost) return "nudge";
  if (growthSpike(input.stats)) return "hype";
  return "idle";
}

/** The fastest-growing metric if it grew 15%+ in 7 days. */
export function growthSpike(stats: ArtistStats) {
  const best = [...stats.metrics].filter((m) => m.delta7d != null).sort((a, b) => b.delta7d! - a.delta7d!)[0];
  return best && best.delta7d! >= 0.15 ? best : null;
}

/** Safe deep link: an app path or null. */
export const safeLink = (link: string | null | undefined) => (link && /^\/[a-z0-9/_-]*$/i.test(link) ? link : null);

const NEVER_MAP: { re: RegExp; item: string }[] = [
  { re: /danc|\bdans/i, item: "Provocări de dans" },
  { re: /skit|sketch|scenet/i, item: "Scenete" },
  { re: /fit ?check|outfit|fashion|\bhaine|\bmod(a|ă)(?![a-zăâîșț])/i, item: "Fit check-uri" },
  { re: /prank|\bfars/i, item: "Farse" },
  { re: /\bpov\b/i, item: "Video-uri POV" },
  { re: /grwm|get ready/i, item: "Video-uri „get ready with me”" },
  { re: /lip[- ]?sync/i, item: "Lip-sync pe piesele altora" },
  { re: /trend(ing)? (sound|audio)|trend|sunete? (de |din |la )?trend/i, item: "Sunete trend" },
  { re: /camera|cameră|talk(ing)? to|\bvorb/i, item: "Vorbit la cameră" },
];

/**
 * Splits the artist's "never do" answer (English or Romanian) into items:
 * "Nu dansez, fără scenete, nu vorbesc la cameră." → Provocări de dans, Scenete, Vorbit la cameră.
 */
export function splitNeverDo(answer: string | null | undefined): string[] {
  if (!answer?.trim()) return [];
  const parts = answer
    .split(/[.,;\n]|\band\b|\bor\b|\s(?:și|sau)\s/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const items: string[] = [];
  for (const part of parts) {
    const known = NEVER_MAP.find((m) => m.re.test(part));
    const item =
      known?.item ??
      part
        .replace(/^(no|never|not|do|i (don't|do not|won't|will not|never)( do)?)\s+/i, "")
        .replace(/^(nu( mai)?|niciodată|fără)\s+((fac|vreau|o să fac|postez)\s+)?/i, "")
        .replace(/^./, (c) => c.toUpperCase());
    if (item.length > 2 && !items.includes(item)) items.push(item);
  }
  return items;
}

/** The artist's own "never do" answer as hard limits on a rider (deterministic, no agent call). */
export function mergeNeverDo<T extends { neverDoes: { item: string; reason: string; from: "artist" | "data" | "rejections" }[] }>(sheet: T, answer: string | null | undefined): T {
  const neverDoes = [...sheet.neverDoes];
  for (const item of splitNeverDo(answer)) {
    if (!neverDoes.some((n) => itemMatches(item, n.item) || itemMatches(n.item, item))) neverDoes.push({ item, reason: "Ai spus-o la început", from: "artist" });
  }
  return { ...sheet, neverDoes };
}

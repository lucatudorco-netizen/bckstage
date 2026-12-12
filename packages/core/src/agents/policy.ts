/**
 * Hard rules every recommendation must pass, as plain code (plan/03 "critic").
 * The demo critic is made only of these rules; the live critic (Claude) gets
 * them in its prompt AND has its verdicts overridden by them, so a banned
 * format can never survive the critic even if the model misses it.
 */
import type { PersonaSheet, PlannedPostDraft } from "../contracts";
import { FORMAT_NAMES } from "./refs";
import type { PreferenceInput } from "./types";

export type BannedFormat = {
  key: string;
  /** Romanian plural noun phrase, used in reasons: "Provocări de dans: nu e stilul tău." */
  label: string;
  /** Matches the format/title/script of a post. */
  pattern: RegExp;
  /** A content pillar matching this means the artist already does it (then it's allowed). */
  allowedIfPillar: RegExp;
};

/**
 * Formats the critic rejects unless they're already one of the artist's content pillars.
 * Labels are Romanian (the artist reads them); patterns match English AND Romanian
 * (rider items, titles and scripts can be in either language).
 */
export const BANNED_FORMATS: BannedFormat[] = [
  { key: "dance_challenge", label: "Provocări de dans", pattern: /\bdanc(e|es|ing)\b|\bchoreo|\bdans|\bcoregrafi/i, allowedIfPillar: /\bdanc(e|es|ing)\b|\bchoreo|\bdans|\bcoregrafi/i },
  { key: "skit", label: "Scenete", pattern: /\bskits?\b|\bcomedy sketch|\bscenet/i, allowedIfPillar: /\bskits?\b|\bcomedy\b|\bscenet|\bcomedi/i },
  { key: "fit_check", label: "Fit check-uri", pattern: /\bfit ?checks?\b|\boutfits?\b|\bootd\b/i, allowedIfPillar: /\bfit ?checks?\b|\bfashion\b|\boutfits?\b|\bmoda\b|\bmodă/i },
  { key: "pov", label: "Video-uri POV", pattern: /\bpov\b/i, allowedIfPillar: /\bpov\b/i },
  { key: "grwm", label: "Video-uri „get ready with me”", pattern: /\bgrwm\b|get ready with me|preg[aă]te[sș]te-te cu mine/i, allowedIfPillar: /\bgrwm\b|get ready with me/i },
  { key: "prank", label: "Farse", pattern: /\bpranks?\b|\bfars[aăe]/i, allowedIfPillar: /\bpranks?\b|\bfars[aăe]/i },
  {
    key: "trend_sound",
    label: "Sunete trend care nu sunt muzica ta",
    pattern: /\btrend(ing|y)? (sound|audio)s?\b|\bviral (sound|audio)s?\b|\bsunet\S* (de |din |la )?trend|\bsunet\S* viral/i,
    allowedIfPillar: /\btrend(ing)? (sound|audio)s?\b|\bsunet\S* (de |din |la )?trend/i,
  },
  { key: "lip_sync", label: "Lip-sync pe piesele altora", pattern: /\blip[- ]?sync/i, allowedIfPillar: /\blip[- ]?sync/i },
  {
    key: "storytime",
    label: "Povești vorbite la cameră",
    pattern: /\bstorytime\b|\btalking[- ]head\b|\btalk(s|ing)? (straight )?(in)?to (the )?camera\b|\bvorb\S*( direct)? (la|în|in|spre) camer/i,
    allowedIfPillar: /\btalk|\bfans?\b|\bvlog|\bq ?& ?a\b|\bspeak|\bvorb|\bfan(i|ii|ilor)\b|întreb/i,
  },
];

/** Text the critic looks at for format checks (not the caption: captions can be in any language). */
export function postText(post: Pick<PlannedPostDraft, "format" | "title" | "script">): string {
  return `${post.format.replace(/[_-]+/g, " ")} | ${post.title} | ${post.script}`;
}

export function bannedFormatsIn(text: string): BannedFormat[] {
  return BANNED_FORMATS.filter((b) => b.pattern.test(text));
}

/** True when one of the artist's pillars already is this format (e.g. a dancer's "Dance videos"). */
export function pillarAllows(banned: BannedFormat, persona: Pick<PersonaSheet, "contentPillars">): boolean {
  return persona.contentPillars.some((p) => banned.allowedIfPillar.test(p.name));
}

const STOP = new Set([
  "a", "an", "the", "to", "of", "on", "in", "with", "and", "or", "that", "his", "her", "their", "my", "no", "any", "aren't", "isn't", "without",
  // Romanian filler (diacritics already stripped by norm)
  "de", "la", "cu", "si", "sau", "fara", "care", "nu", "sunt", "e", "pe", "din", "lui", "ei", "lor", "un", "o", "ale", "al", "tau", "ta", "tale", "mea", "meu",
]);
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));

/**
 * Does a "never does" item / rejected preference apply to this post?
 * 1. If the item names a banned format ("Dance challenges", "Trend sounds…"), any post in that format matches.
 * 2. Otherwise, the item's words (minus filler) all appear, in order, in the post text.
 */
export function itemMatches(item: string, text: string): boolean {
  const categories = bannedFormatsIn(item);
  if (categories.length > 0) return categories.some((c) => c.pattern.test(text));
  const hay = ` ${norm(text).join(" ")} `;
  // A learned "rejected format" is stored by its display name ("Fragmente din studio"):
  // it matches posts in that format key, whatever language the name is in.
  const key = formatKeyByName(item);
  if (key && hay.includes(` ${norm(key.replace(/[_-]+/g, " ")).join(" ")} `)) return true;
  const words = norm(item).filter((w) => !STOP.has(w));
  if (words.length === 0) return false;
  return hay.includes(` ${words.join(" ")} `);
}

/** The format key whose Romanian name (or English "Live crew"-style name) is `name`, if any. */
function formatKeyByName(name: string): string | null {
  const n = norm(name).join(" ");
  if (!n) return null;
  for (const [key, ro] of Object.entries(FORMAT_NAMES)) {
    if (norm(ro).join(" ") === n || norm(key.replace(/[_-]+/g, " ")).join(" ") === n) return key;
  }
  return null;
}

// ---------- Caption voice ----------

const EMOJI = /\p{Extended_Pictographic}/u;

/** Words in a caption, ignoring hashtags, mentions and emoji. */
export function captionWords(caption: string): number {
  return caption
    .split(/\s+/)
    .filter((w) => w && !w.startsWith("#") && !w.startsWith("@"))
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export const CAPTION_RANGE: Record<PersonaSheet["voice"]["captionLength"], { min: number; max: number; text: string }> = {
  "1-3 words": { min: 1, max: 3, text: "1-3 cuvinte" },
  short: { min: 1, max: 20, text: "caption-uri scurte (până la ~20 de cuvinte)" },
  long: { min: 12, max: 400, text: "caption-uri lungi, cu o poveste (12+ cuvinte)" },
};

export function captionLengthOk(caption: string, length: PersonaSheet["voice"]["captionLength"]): { ok: boolean; words: number } {
  const words = captionWords(caption);
  const r = CAPTION_RANGE[length];
  return { ok: words >= r.min && words <= r.max, words };
}

export const hasEmoji = (s: string) => EMOJI.test(s);

/** Hashtags that are spam, not marketing (plan/03: no #fyp spam). */
export const SPAM_HASHTAGS = /^#?(fyp|foryou|foryoupage|viral|xyzbca|trending|explore|explorepage|tiktok|reels|instagood)$/i;

// ---------- The rule-based verdict ----------

export type RuleVerdict = { verdict: "approve" | "reject"; reason: string; violated: string | null; fix: string | null };

const SOURCE_TEXT = { artist: "ai spus-o la început", data: "nu apare în postările tale", rejections: "ai respins-o înainte" } as const;
const notYou = (item: string) => `„${item}” nu e pentru tine`;
/** "1 cuvânt", "5 cuvinte", "24 de cuvinte". */
const wordsRo = (n: number) => `${n} ${n === 1 ? "cuvânt" : n % 100 >= 20 || (n > 0 && n % 100 === 0) ? "de cuvinte" : "cuvinte"}`;

function swapFix(persona: PersonaSheet): string {
  const top = persona.contentPillars[0];
  return top ? `Pune în loc ${top.name.toLowerCase()}, în aceeași zi.` : "Pune în loc ceva ce postezi deja.";
}

/**
 * Hard-rule check of one post. Returns a reject verdict for the first rule it
 * breaks, or an approve verdict when none apply. Order = how bad it is.
 */
export function ruleVerdict(
  persona: PersonaSheet,
  preferences: PreferenceInput[],
  post: Pick<PlannedPostDraft, "format" | "title" | "script" | "caption" | "dataRefs">,
): RuleVerdict {
  const text = postText(post);

  for (const nd of persona.neverDoes) {
    if (itemMatches(nd.item, text)) {
      return { verdict: "reject", reason: `${notYou(nd.item)}: ${SOURCE_TEXT[nd.from]}.`, violated: `neverDoes: ${nd.item}`, fix: swapFix(persona) };
    }
  }
  for (const pref of preferences) {
    if (pref.kind !== "rejected_format") continue;
    if (itemMatches(pref.value, text)) {
      const times = pref.learnedFrom === 1 ? "o dată" : `de ${pref.learnedFrom} ori`;
      return { verdict: "reject", reason: `Ai respins „${pref.value}” ${times}.`, violated: `preference: ${pref.value}`, fix: swapFix(persona) };
    }
  }
  for (const banned of bannedFormatsIn(text)) {
    if (pillarAllows(banned, persona)) continue;
    return {
      verdict: "reject",
      reason: `${banned.label}: nu e stilul tău.`,
      violated: `format outside contentPillars: ${banned.label}`,
      fix: swapFix(persona),
    };
  }
  if (post.dataRefs.length === 0) {
    return {
      verdict: "reject",
      reason: "Motivul nu se sprijină pe postările sau cifrele tale.",
      violated: "no dataRefs",
      fix: "Arată postările sau cifrele din care vine ideea.",
    };
  }
  const len = captionLengthOk(post.caption, persona.voice.captionLength);
  if (!len.ok) {
    const want = CAPTION_RANGE[persona.voice.captionLength].text;
    const example = persona.voice.examples[0];
    return {
      verdict: "reject",
      reason: `Caption-ul are ${wordsRo(len.words)}; tu scrii ${want}.`,
      violated: "voice: captionLength",
      fix: example ? `Rescrie-l ca „${example}”.` : `Rescrie-l: ${want}.`,
    };
  }
  if (persona.voice.emoji === "none" && hasEmoji(post.caption)) {
    return { verdict: "reject", reason: "Nu folosești emoji în caption-uri.", violated: "voice: emoji", fix: "Scoate emoji-urile." };
  }
  const pillar = matchPillar(post.format, persona);
  return {
    verdict: "approve",
    reason: pillar ? `Se potrivește cu ${pillar.name.toLowerCase()} și are cifrele tale în spate.` : "Se potrivește cu ce postezi și are cifrele tale în spate.",
    violated: null,
    fix: null,
  };
}

/** Hard-rule check of a caption on its own (caption mode). */
export function captionVerdict(persona: PersonaSheet, caption: { caption: string; hashtags: string[] }): RuleVerdict {
  const tags = caption.hashtags.join(" ");
  for (const nd of persona.neverDoes) {
    if (itemMatches(nd.item, `${caption.caption} ${tags}`)) {
      return { verdict: "reject", reason: `${notYou(nd.item)}: ${SOURCE_TEXT[nd.from]}.`, violated: `neverDoes: ${nd.item}`, fix: "Rescrie-l fără asta." };
    }
  }
  const len = captionLengthOk(caption.caption, persona.voice.captionLength);
  if (!len.ok) {
    const want = CAPTION_RANGE[persona.voice.captionLength].text;
    const example = persona.voice.examples[0];
    return {
      verdict: "reject",
      reason: `Caption-ul are ${wordsRo(len.words)}; tu scrii ${want}.`,
      violated: "voice: captionLength",
      fix: example ? `Rescrie-l ca „${example}”.` : `Rescrie-l: ${want}.`,
    };
  }
  if (persona.voice.emoji === "none" && hasEmoji(caption.caption)) {
    return { verdict: "reject", reason: "Nu folosești emoji în caption-uri.", violated: "voice: emoji", fix: "Scoate emoji-urile." };
  }
  const spam = caption.hashtags.find((h) => SPAM_HASHTAGS.test(h));
  if (spam) return { verdict: "reject", reason: `${spam} e spam, nu marketing.`, violated: "hashtags: spam", fix: "Folosește titlul piesei, genul sau scena." };
  if (caption.hashtags.length > 5) return { verdict: "reject", reason: "Prea multe hashtag-uri; 2-4 relevante merg mai bine.", violated: "hashtags: count", fix: "Păstrează cele mai relevante 3." };
  return { verdict: "approve", reason: "Sună a tine și are lungimea potrivită.", violated: null, fix: null };
}

// ---------- Pillars ----------

const slug = (s: string) => norm(s).join("_");

/** The format key behind a pillar: from its "<artistId>:format:<key>" evidence, else its name. */
export function pillarKey(pillar: PersonaSheet["contentPillars"][number]): string {
  for (const ref of pillar.evidence) {
    const i = ref.id.indexOf(":format:");
    if (ref.type === "metric" && i >= 0) return ref.id.slice(i + ":format:".length);
  }
  return slug(pillar.name);
}

/** The pillar a post format belongs to (by key or by name), if any. */
export function matchPillar(format: string, persona: Pick<PersonaSheet, "contentPillars">) {
  const f = slug(format);
  return persona.contentPillars.find((p) => slug(pillarKey(p)) === f || slug(p.name) === f) ?? null;
}

/**
 * Hard rules every recommendation must pass, as plain code (plan/03 "critic").
 * The demo critic is made only of these rules; the live critic (Claude) gets
 * them in its prompt AND has its verdicts overridden by them, so a banned
 * format can never survive the critic even if the model misses it.
 */
import type { PersonaSheet, PlannedPostDraft } from "../contracts";
import type { PreferenceInput } from "./types";

export type BannedFormat = {
  key: string;
  /** Plural noun phrase, used in reasons: "Dance challenges aren't something you do". */
  label: string;
  /** Matches the format/title/script of a post. */
  pattern: RegExp;
  /** A content pillar matching this means the artist already does it (then it's allowed). */
  allowedIfPillar: RegExp;
};

/** Formats the critic rejects unless they're already one of the artist's content pillars. */
export const BANNED_FORMATS: BannedFormat[] = [
  { key: "dance_challenge", label: "Dance challenges", pattern: /\bdanc(e|es|ing)\b|\bchoreo/i, allowedIfPillar: /\bdanc(e|es|ing)\b|\bchoreo/i },
  { key: "skit", label: "Skits", pattern: /\bskits?\b|\bcomedy sketch/i, allowedIfPillar: /\bskits?\b|\bcomedy\b/i },
  { key: "fit_check", label: "Fit checks", pattern: /\bfit ?checks?\b|\boutfits?\b|\bootd\b/i, allowedIfPillar: /\bfit ?checks?\b|\bfashion\b|\boutfits?\b/i },
  { key: "pov", label: "POV videos", pattern: /\bpov\b/i, allowedIfPillar: /\bpov\b/i },
  { key: "grwm", label: "Get-ready-with-me videos", pattern: /\bgrwm\b|get ready with me/i, allowedIfPillar: /\bgrwm\b|get ready with me/i },
  { key: "prank", label: "Pranks", pattern: /\bpranks?\b/i, allowedIfPillar: /\bpranks?\b/i },
  {
    key: "trend_sound",
    label: "Trending sounds that aren't your music",
    pattern: /\btrend(ing|y)? (sound|audio)s?\b|\bviral (sound|audio)s?\b/i,
    allowedIfPillar: /\btrend(ing)? (sound|audio)s?\b/i,
  },
  { key: "lip_sync", label: "Lip-syncs to other artists' songs", pattern: /\blip[- ]?sync/i, allowedIfPillar: /\blip[- ]?sync/i },
  {
    key: "storytime",
    label: "Talking-to-camera storytimes",
    pattern: /\bstorytime\b|\btalking[- ]head\b|\btalk(s|ing)? (straight )?(in)?to (the )?camera\b/i,
    allowedIfPillar: /\btalk|\bfans?\b|\bvlog|\bq ?& ?a\b|\bspeak/i,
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

const STOP = new Set(["a", "an", "the", "to", "of", "on", "in", "with", "and", "or", "that", "his", "her", "their", "my", "no", "any", "aren't", "isn't", "without"]);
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
  const words = norm(item).filter((w) => !STOP.has(w));
  if (words.length === 0) return false;
  const hay = ` ${norm(text).join(" ")} `;
  return hay.includes(` ${words.join(" ")} `);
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
  "1-3 words": { min: 1, max: 3, text: "1-3 words" },
  short: { min: 1, max: 20, text: "short captions (up to ~20 words)" },
  long: { min: 12, max: 400, text: "long captions with a story (12+ words)" },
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

const isPlural = (s: string) => /s$/i.test(s.trim().split(/\s+/).pop() ?? "");
const notYou = (item: string) => `${item} ${isPlural(item) ? "aren't" : "isn't"} something you do`;
const SOURCE_TEXT = { artist: "you said so in onboarding", data: "none of your posts do it", rejections: "you rejected it before" } as const;

function swapFix(persona: PersonaSheet): string {
  const top = persona.contentPillars[0];
  return top ? `Swap it for ${top.name.toLowerCase()} on the same day.` : "Swap it for something you already post.";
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
      const times = pref.learnedFrom === 1 ? "once" : `${pref.learnedFrom} times`;
      return { verdict: "reject", reason: `You rejected ${pref.value.toLowerCase()} ${times} before.`, violated: `preference: ${pref.value}`, fix: swapFix(persona) };
    }
  }
  for (const banned of bannedFormatsIn(text)) {
    if (pillarAllows(banned, persona)) continue;
    return {
      verdict: "reject",
      reason: `${banned.label} aren't part of what you post. Influencer formats don't fit you.`,
      violated: `format outside contentPillars: ${banned.label}`,
      fix: swapFix(persona),
    };
  }
  if (post.dataRefs.length === 0) {
    return {
      verdict: "reject",
      reason: "The why doesn't point to any of your own posts or numbers.",
      violated: "no dataRefs",
      fix: "Cite the posts or numbers this idea comes from.",
    };
  }
  const len = captionLengthOk(post.caption, persona.voice.captionLength);
  if (!len.ok) {
    const want = CAPTION_RANGE[persona.voice.captionLength].text;
    const example = persona.voice.examples[0];
    return {
      verdict: "reject",
      reason: `The caption is ${len.words} word${len.words === 1 ? "" : "s"}; you write ${want}.`,
      violated: "voice: captionLength",
      fix: example ? `Rewrite it like "${example}".` : `Rewrite it as ${want}.`,
    };
  }
  if (persona.voice.emoji === "none" && hasEmoji(post.caption)) {
    return { verdict: "reject", reason: "You don't use emoji in captions.", violated: "voice: emoji", fix: "Drop the emoji." };
  }
  const pillar = matchPillar(post.format, persona);
  return {
    verdict: "approve",
    reason: pillar ? `Fits ${pillar.name.toLowerCase()}, and it's backed by your own numbers.` : "Fits what you already post, backed by your own numbers.",
    violated: null,
    fix: null,
  };
}

/** Hard-rule check of a caption on its own (caption mode). */
export function captionVerdict(persona: PersonaSheet, caption: { caption: string; hashtags: string[] }): RuleVerdict {
  const tags = caption.hashtags.join(" ");
  for (const nd of persona.neverDoes) {
    if (itemMatches(nd.item, `${caption.caption} ${tags}`)) {
      return { verdict: "reject", reason: `${notYou(nd.item)}: ${SOURCE_TEXT[nd.from]}.`, violated: `neverDoes: ${nd.item}`, fix: "Rewrite it without that." };
    }
  }
  const len = captionLengthOk(caption.caption, persona.voice.captionLength);
  if (!len.ok) {
    const want = CAPTION_RANGE[persona.voice.captionLength].text;
    const example = persona.voice.examples[0];
    return {
      verdict: "reject",
      reason: `The caption is ${len.words} word${len.words === 1 ? "" : "s"}; you write ${want}.`,
      violated: "voice: captionLength",
      fix: example ? `Rewrite it like "${example}".` : `Rewrite it as ${want}.`,
    };
  }
  if (persona.voice.emoji === "none" && hasEmoji(caption.caption)) {
    return { verdict: "reject", reason: "You don't use emoji in captions.", violated: "voice: emoji", fix: "Drop the emoji." };
  }
  const spam = caption.hashtags.find((h) => SPAM_HASHTAGS.test(h));
  if (spam) return { verdict: "reject", reason: `${spam} is spam, not marketing.`, violated: "hashtags: spam", fix: "Use the release title, genre or scene instead." };
  if (caption.hashtags.length > 5) return { verdict: "reject", reason: "Too many hashtags; 2-4 relevant ones work better.", violated: "hashtags: count", fix: "Keep the 3 most relevant." };
  return { verdict: "approve", reason: "Sounds like you, right length.", violated: null, fix: null };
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

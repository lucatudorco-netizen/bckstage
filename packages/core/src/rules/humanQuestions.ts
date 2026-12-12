/**
 * Clarifying questions shown to the artist in a pop-up must read like a
 * person wrote them: dates as "Sat 14 Dec" (never ISO or "14.12"), the full
 * release title (never initials like "PBY"), at most 2 questions with 2-3
 * short options each. Pure code, applied after the model.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-12-14" → "Mon 14 Dec". Invalid input is returned as-is. */
export function humanDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime()) || d.getUTCMonth() !== Number(m[2]) - 1) return iso;
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** Only ISO dates ("2026-12-31", with or without a time) → "Thu 31 Dec". Safe on labels with numbers like "2.10×". */
export function humanizeIsoDates(text: string): string {
  return text.replace(/\b(\d{4}-\d{2}-\d{2})(?:T[\d:.]+Z?)?\b/g, (_, iso: string) => humanDate(iso));
}

/** Initials of a multi-word title ("Pretty Boy Yung" → "PBY"), or null for one-word titles. */
function initialsOf(title: string): string | null {
  const words = title.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words.length < 2) return null;
  return words.map((w) => w.match(/[\p{L}\p{N}]/u)![0]!.toUpperCase()).join("");
}

/** Rewrites dates and release-title abbreviations in one line of text. */
export function humanizeText(text: string, ctx: { releaseTitle?: string | null } = {}): string {
  let out = text
    // ISO dates (optionally with a time part)
    .replace(/\b(\d{4}-\d{2}-\d{2})(?:T[\d:.]+Z?)?\b/g, (_, iso: string) => humanDate(iso))
    // 14.12 / 14.12.2026 / 14/12 / 14/12/2026 → "14 Dec"
    // (a two-digit month or a year is required, so "2.5" stays a number)
    .replace(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b(?![×x%.,]?\d|×|x\b|%)/g, (all, d: string, mo: string, y?: string) => {
      if (mo.length < 2 && !y) return all;
      const day = Number(d);
      const month = Number(mo);
      if (day < 1 || day > 31 || month < 1 || month > 12) return all;
      return `${day} ${MONTHS[month - 1]}`;
    });
  const title = ctx.releaseTitle?.trim();
  const initials = title ? initialsOf(title) : null;
  if (title && initials && initials.length >= 2) {
    out = out.replace(new RegExp(`\\b${initials}\\b`, "g"), title);
  }
  return out.replace(/\s+/g, " ").trim();
}

export type ClarifyingQuestion = { question: string; options: string[] | null };

/** At most 2 questions, 2-3 short options each, humanized. Empty questions are dropped. */
export function humanizeQuestions(questions: ClarifyingQuestion[], ctx: { releaseTitle?: string | null } = {}): ClarifyingQuestion[] {
  const out: ClarifyingQuestion[] = [];
  const seen = new Set<string>();
  for (const q of questions) {
    const question = humanizeText(q.question, ctx);
    if (!question || seen.has(question.toLowerCase())) continue;
    seen.add(question.toLowerCase());
    const options = (q.options ?? [])
      .map((o) => humanizeText(o, ctx))
      .filter(Boolean)
      .slice(0, 3);
    out.push({ question, options: options.length >= 2 ? options : null });
    if (out.length === 2) break;
  }
  return out;
}

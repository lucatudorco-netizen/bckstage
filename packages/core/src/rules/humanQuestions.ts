const MONTHS = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sept.", "oct.", "nov.", "dec."];
const DAYS = ["dum.", "lun.", "mar.", "mie.", "joi", "vin.", "sâm."];

const tidy = (text: string) => text.replace(/\b(ian|feb|mar|apr|iun|iul|aug|sept|oct|nov|dec)\.(?=[?!.,:;)])/g, "$1");

export function humanDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime()) || d.getUTCMonth() !== Number(m[2]) - 1) return iso;
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function humanizeIsoDates(text: string): string {
  return tidy(text.replace(/\b(\d{4}-\d{2}-\d{2})(?:T[\d:.]+Z?)?\b/g, (_, iso: string) => humanDate(iso)));
}

function initialsOf(title: string): string | null {
  const words = title.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words.length < 2) return null;
  return words.map((w) => w.match(/[\p{L}\p{N}]/u)![0]!.toUpperCase()).join("");
}

export function humanizeText(text: string, ctx: { releaseTitle?: string | null } = {}): string {
  let out = text
    .replace(/\b(\d{4}-\d{2}-\d{2})(?:T[\d:.]+Z?)?\b/g, (_, iso: string) => humanDate(iso))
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
  return tidy(out).replace(/\s+/g, " ").trim();
}

export type ClarifyingQuestion = { question: string; options: string[] | null };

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

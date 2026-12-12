import type { OnboardingAnswers } from "@bckstage/core/contracts";

/**
 * The onboarding questions (plan/01-flow.md, Flow 1). Order is the order on screen.
 * `value` is what the API stores and the server rules match (English); `label` is what the artist reads.
 */
export const goalOptions = [
  { value: "Grow a new release", label: "Să crească o lansare", hint: "Un single sau un album" },
  { value: "Grow my audience", label: "Mai mulți fani", hint: "Urmăritori și ascultători" },
  { value: "Fill my next shows", label: "Lume la concerte", hint: "Săli pline" },
  { value: "Get noticed by labels", label: "Să mă observe casele de discuri", hint: "Creștere constantă, reală" },
] as const;

/** `years` is the lower bound of the range, which is what the contract's integer stores. */
export const yearsOptions = [
  { label: "Sub un an", years: 0 },
  { label: "1–2 ani", years: 1 },
  { label: "3–5 ani", years: 3 },
  { label: "Peste 5 ani", years: 6 },
] as const;

export const neverOptions = [
  { value: "Skits", label: "Scenete" },
  { value: "Dance challenges", label: "Dansuri pe trend" },
  { value: "Fit checks", label: "Ținute" },
  { value: "Talking to camera", label: "Vorbit la cameră" },
  { value: "POV videos", label: "Clipuri POV" },
] as const;

export const questionTitles = [
  "Ce vrei în următoarele 3 luni?",
  "De cât timp faci muzică?",
  "Ai o lansare în curând?",
  "Muzica ta în trei cuvinte",
  "Ce n-ai posta niciodată?",
] as const;

export const QUESTION_COUNT = questionTitles.length;

export type Draft = {
  goal: string | null;
  years: number | null;
  hasRelease: boolean | null;
  releaseTitle: string;
  releaseDate: string;
  words: [string, string, string];
  never: string[];
  otherOn: boolean;
  neverOther: string;
};

export const emptyDraft: Draft = {
  goal: null,
  years: null,
  hasRelease: null,
  releaseTitle: "",
  releaseDate: "",
  words: ["", "", ""],
  never: [],
  otherOn: false,
  neverOther: "",
};

/** Can the artist move past question `i`? The last one is optional: "none of these" is an answer. */
export function isAnswered(d: Draft, i: number): boolean {
  switch (i) {
    case 0:
      return d.goal !== null;
    case 1:
      return d.years !== null;
    case 2:
      return d.hasRelease === false || (d.hasRelease === true && d.releaseTitle.trim() !== "" && /^\d{4}-\d{2}-\d{2}$/.test(d.releaseDate));
    case 3:
      return d.words.some((w) => w.trim() !== "");
    default:
      return true;
  }
}

/** Map the draft to the OnboardingAnswers contract. */
export function toAnswers(d: Draft): OnboardingAnswers {
  const never = [...d.never, d.otherOn ? d.neverOther.trim() : ""].filter(Boolean);
  return {
    goal: d.goal ?? "",
    yearsMakingMusic: d.years ?? 0,
    release: d.hasRelease ? { title: d.releaseTitle.trim(), date: d.releaseDate } : null,
    threeWords: d.words.map((w) => w.trim()).filter(Boolean).slice(0, 3),
    neverDo: never.join(", "),
  };
}

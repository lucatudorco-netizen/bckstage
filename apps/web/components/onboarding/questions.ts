import type { OnboardingAnswers } from "@bckstage/core/contracts";

/** The onboarding questions (plan/01-flow.md, Flow 1). Order is the order on screen. */
export const goalOptions = [
  { value: "Grow a new release", hint: "A single or album you're putting out" },
  { value: "Grow my audience", hint: "More followers and listeners overall" },
  { value: "Fill my next shows", hint: "Get people to the concerts" },
  { value: "Get noticed by labels", hint: "Show steady, real growth" },
] as const;

/** `years` is the lower bound of the range, which is what the contract's integer stores. */
export const yearsOptions = [
  { label: "Less than a year", years: 0 },
  { label: "1 to 2 years", years: 1 },
  { label: "3 to 5 years", years: 3 },
  { label: "More than 5 years", years: 6 },
] as const;

export const neverOptions = ["Skits", "Dance challenges", "Fit checks", "Talking to camera", "POV videos"] as const;

export const questionTitles = [
  "What should the next three months bring?",
  "How long have you been making music?",
  "Do you have a release coming up?",
  "Describe your music and image in three words",
  "What would you never do on social media?",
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

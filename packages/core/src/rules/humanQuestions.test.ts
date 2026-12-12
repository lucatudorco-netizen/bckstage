/** Run: pnpm --filter @bckstage/core exec tsx --test src/rules/humanQuestions.test.ts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { humanDate, humanizeIsoDates, humanizeQuestions, humanizeText } from "./humanQuestions";

test("ISO and dotted dates become '14 Dec' style", () => {
  assert.equal(humanDate("2026-12-14"), "Mon 14 Dec");
  assert.equal(humanizeText("Is the video ready by 2026-12-19?"), "Is the video ready by Sat 19 Dec?");
  assert.equal(humanizeText("Show on 14.12?"), "Show on 14 Dec?");
  assert.equal(humanizeText("Show on 1/1/2027?"), "Show on 1 Jan?");
  assert.equal(humanizeText("Version 2.5 is fine"), "Version 2.5 is fine");
  assert.equal(humanizeText("Snippets do 2.10× your median"), "Snippets do 2.10× your median");
  assert.equal(humanizeIsoDates("PBY: release day 2026-12-31 (2.10×)"), "PBY: release day Thu 31 Dec (2.10×)");
});

test("release initials are expanded to the full title", () => {
  assert.equal(humanizeText("Is the PBY video ready?", { releaseTitle: "Pretty Boy Yung" }), "Is the Pretty Boy Yung video ready?");
  assert.equal(humanizeText("Is the NEON video ready?", { releaseTitle: "Neon" }), "Is the NEON video ready?");
});

test("max 2 questions, 2-3 options, duplicates dropped", () => {
  const out = humanizeQuestions([
    { question: "A?", options: ["1", "2", "3", "4"] },
    { question: "a?", options: ["x", "y"] },
    { question: "B?", options: ["only one"] },
    { question: "C?", options: ["x", "y"] },
  ]);
  assert.deepEqual(out, [
    { question: "A?", options: ["1", "2", "3"] },
    { question: "B?", options: null },
  ]);
});

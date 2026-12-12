/** Run: pnpm --filter @bckstage/core exec tsx --test src/rules/humanQuestions.test.ts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { humanDate, humanizeIsoDates, humanizeQuestions, humanizeText } from "./humanQuestions";

test("ISO and dotted dates become Romanian '14 dec.' style", () => {
  assert.equal(humanDate("2026-12-14"), "lun. 14 dec.");
  assert.equal(humanizeText("Videoclipul e gata până pe 2026-12-19?"), "Videoclipul e gata până pe sâm. 19 dec?");
  assert.equal(humanizeText("Concert pe 14.12?"), "Concert pe 14 dec?");
  assert.equal(humanizeText("Concert pe 1/1/2027, la Cluj"), "Concert pe 1 ian, la Cluj");
  assert.equal(humanizeText("Concert pe 3.05.2027"), "Concert pe 3 mai");
  assert.equal(humanizeText("Version 2.5 is fine"), "Version 2.5 is fine");
  assert.equal(humanizeText("Snippets do 2.10× your median"), "Snippets do 2.10× your median");
  assert.equal(humanizeIsoDates("PBY: ziua lansării 2026-12-31 (2.10×)"), "PBY: ziua lansării joi 31 dec. (2.10×)");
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

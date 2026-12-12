/** Run: pnpm --filter @bckstage/core exec tsx --test src/agents/policy.test.ts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { weekdayIndex, weekdayRo } from "../lib/dates";
import { bannedFormatsIn, itemMatches, pillarAllows } from "./policy";
import { splitNeverDo } from "./shared";

test("banned formats are caught in English and Romanian", () => {
  assert.deepEqual(bannedFormatsIn("Provocare de dans pe refren").map((b) => b.key), ["dance_challenge"]);
  assert.deepEqual(bannedFormatsIn("Dance challenge on the chorus").map((b) => b.key), ["dance_challenge"]);
  assert.deepEqual(bannedFormatsIn("Povești vorbite la cameră, fără chitară").map((b) => b.key), ["storytime"]);
  assert.deepEqual(bannedFormatsIn("Sunete trend care nu sunt piesele tale").map((b) => b.key), ["trend_sound"]);
  // Ordinary Romanian scripts don't trip the matchers.
  assert.deepEqual(bannedFormatsIn("studio snippet | Fragment din studio | O dublă, fără vorbit, tăiat pe beat."), []);
  assert.deepEqual(bannedFormatsIn("acoustic | Neon acustic | La final, privește în cameră și zâmbește."), []);
});

test("rider items and learned preferences match posts in either language", () => {
  assert.equal(itemMatches("Provocări de dans", "Dance challenge | Dance challenge on the Beton chorus | 15s"), true);
  assert.equal(itemMatches("Dance challenges", "dance challenge | Provocare de dans pe refren | 15s"), true);
  // A rejected format stored by its Romanian name matches posts in that format key.
  assert.equal(itemMatches("Clipuri live cu crew-ul", "live crew | Crew-ul aude Beton prima dată | 20s"), true);
  assert.equal(itemMatches("Live crew", "live crew | anything | 20s"), true);
  assert.equal(itemMatches("Clipuri live cu crew-ul", "studio snippet | Studio | 15s"), false);
});

test("a talking pillar (Romanian name) still allows talking to camera", () => {
  const storytime = bannedFormatsIn("storytime")[0]!;
  assert.equal(pillarAllows(storytime, { contentPillars: [{ name: "Vorbit cu fanii", share: 0.3, evidence: [] }] }), true);
  assert.equal(pillarAllows(storytime, { contentPillars: [{ name: "Fragmente din studio", share: 0.3, evidence: [] }] }), false);
});

test("the artist's never-do answer splits into Romanian items", () => {
  assert.deepEqual(splitNeverDo("Fără dans, fără scenete, nu vorbesc la cameră."), ["Provocări de dans", "Scenete", "Vorbit la cameră"]);
  assert.deepEqual(splitNeverDo("No dancing, no skits, I don't talk to the camera."), ["Provocări de dans", "Scenete", "Vorbit la cameră"]);
  assert.deepEqual(splitNeverDo("Fără farse și fără fit check-uri. Nu sunt cont de modă."), ["Farse", "Fit check-uri"]);
});

test("weekday names in English or Romanian", () => {
  assert.equal(weekdayIndex("Saturday"), 5);
  assert.equal(weekdayIndex("sâmbătă"), 5);
  assert.equal(weekdayIndex("Mar."), 1);
  assert.equal(weekdayRo("Sunday"), "duminică");
  assert.equal(weekdayRo("whenever"), "whenever");
});

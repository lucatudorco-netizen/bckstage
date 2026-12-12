/** Run: pnpm --filter @bckstage/core exec tsx --test src/rules/postFormat.test.ts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyPostFormat, hashtagsOf, isOriginalSound, isPostFormat } from "./postFormat";

test("music video from a YouTube 'Artist - Title (dir. by …)' upload", () => {
  assert.equal(classifyPostFormat({ platform: "youtube", caption: "6teenmolly - OVERLY (dir. by @uzionrapidfire )", durationSec: 170 }), "music_video");
  assert.equal(classifyPostFormat({ platform: "youtube", caption: "6teenmolly - NU MA RAM", durationSec: 150 }), "music_video");
});

test("keywords, including Romanian with diacritics", () => {
  assert.equal(classifyPostFormat({ platform: "tiktok", caption: "late night in the studio #snippet" }), "studio_snippet");
  assert.equal(classifyPostFormat({ platform: "instagram", caption: "piesă nouă, vineri pe toate platformele" }), "release_promo");
  assert.equal(classifyPostFormat({ platform: "tiktok", caption: "aseară pe scenă la Cluj 🔥" }), "concert");
  assert.equal(classifyPostFormat({ platform: "tiktok", caption: "#behind_the_scenes de la filmare" }), "bts");
  // "backstage" is BTS, not a concert ("stage" must match as a whole word)
  assert.equal(classifyPostFormat({ platform: "tiktok", caption: "backstage before the show" }), "bts");
});

test("weak signals and the honest fallback", () => {
  assert.equal(classifyPostFormat({ platform: "tiktok", caption: '"NU MA RAM" out friday?', sound: "original sound - 6teenmolly", durationSec: 20 }), "studio_snippet");
  assert.equal(classifyPostFormat({ platform: "tiktok", caption: "🖤", sound: "original sound - x", durationSec: 12 }), "other");
  assert.equal(classifyPostFormat({ platform: "instagram", caption: "" }), "other");
});

test("helpers", () => {
  assert.deepEqual(hashtagsOf("new one #Trap #rap_ro"), ["trap", "rap_ro"]);
  assert.equal(isOriginalSound("sunet original - 6teenmolly"), true);
  assert.equal(isOriginalSound("Blinding Lights", "6teenmolly"), false);
  assert.equal(isPostFormat("studio_snippet"), true);
  assert.equal(isPostFormat("vlogging"), false);
});

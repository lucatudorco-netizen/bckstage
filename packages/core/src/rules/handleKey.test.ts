/** Run: pnpm --filter @bckstage/core exec tsx --test src/rules/handleKey.test.ts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { handleSetKey, normalizeHandle, normalizeSpotifyId } from "./handleKey";

test("handles ignore case, @ and profile URLs", () => {
  assert.equal(normalizeHandle("@6TeenMolly"), "6teenmolly");
  assert.equal(normalizeHandle("https://www.tiktok.com/@6teenmolly/"), "6teenmolly");
  assert.equal(normalizeHandle("https://youtube.com/@6teenmolly-p1r?si=1"), "6teenmolly-p1r");
  assert.equal(normalizeHandle("  "), null);
});

test("spotify ids from URLs, URIs and bare ids", () => {
  assert.equal(normalizeSpotifyId("https://open.spotify.com/intl-de/artist/2dHEKBDFRQCRi5QZZLaPTD?si=x"), "2dhekbdfrqcri5qzzlaptd");
  assert.equal(normalizeSpotifyId("spotify:artist:2dHEKBDFRQCRi5QZZLaPTD"), "2dhekbdfrqcri5qzzlaptd");
  assert.equal(normalizeSpotifyId("2dHEKBDFRQCRi5QZZLaPTD"), "2dhekbdfrqcri5qzzlaptd");
});

test("same set → same key; a different set or no handles → different / null", () => {
  const a = handleSetKey({ handles: { tiktok: "@6teenmolly", instagram: "6TEENMOLLY", youtube: "@6teenmolly-p1r" }, spotifyArtistId: "2dHEKBDFRQCRi5QZZLaPTD" });
  const b = handleSetKey({ handles: { tiktok: "6teenmolly", instagram: "@6teenmolly", youtube: "6teenmolly-p1r", spotify: "x" }, spotifyArtistId: "2dhekbdfrqcri5qzzlaptd" });
  assert.equal(a, b);
  assert.notEqual(a, handleSetKey({ handles: { tiktok: "6teenmolly" } }));
  assert.equal(handleSetKey({ handles: {} }), null);
});

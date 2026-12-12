/**
 * Offline check of the integrations (no network, no keys):
 *   BCKSTAGE_FORCE_DEMO=1 pnpm --filter @bckstage/core exec tsx src/integrations/demo-check.ts
 * Exercises the demo implementations, plus the live normalizers and the webhook
 * signature check against hand-made inputs shaped like the docs.
 */
import { createHmac } from "node:crypto";
import { demoId } from "../lib/demo-id";
import { getCoverGenerators, getListenersSource, getPostingProvider, getPushSender, getSocialSources, getTrendSource } from "./index";
import type { ArtistRef } from "./types";
import { normalizeInstagram, normalizeTikTok, views7d } from "./scrapecreators";
import { decodePostId, encodePostId, mapZernioStatus, normalizeAnalyticsPost, verifyZernioSignature } from "./zernio";

process.env.BCKSTAGE_FORCE_DEMO = "1";
const results: { name: string; ok: boolean; info: string }[] = [];
async function check(name: string, fn: () => Promise<string> | string) {
  try {
    results.push({ name, ok: true, info: await fn() });
  } catch (err) {
    results.push({ name, ok: false, info: (err as Error).message });
  }
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

const trap: ArtistRef = { artistId: demoId("trap/artist"), demoKey: "trap", handles: { tiktok: "novac.wav", instagram: "novac.wav", youtube: "novacwav" }, spotifyArtistId: "demo-novac", providerProfileId: "demo-profile-trap" };
const shadow: ArtistRef = { artistId: demoId("shadow-1/artist"), demoKey: "shadow-1", handles: { tiktok: "liasorin" }, spotifyArtistId: null, providerProfileId: null };
const stranger: ArtistRef = { artistId: "00000000-0000-4000-8000-000000000000", demoKey: null, handles: { tiktok: "someone" }, spotifyArtistId: null, providerProfileId: null };

await check("factories are demo", () => {
  const names = [getPostingProvider().name, ...getSocialSources().map((s) => s.name), ...getCoverGenerators().map((g) => g.name)];
  assert(names.every((n) => n === "demo"), `got ${names.join(",")}`);
  return `posting=${getPostingProvider().name}, social=[${getSocialSources().map((s) => s.name)}], covers=[${getCoverGenerators().map((g) => g.name)}], push.enabled=${getPushSender().enabled}`;
});

await check("trap posts + metrics", async () => {
  const src = getSocialSources()[0]!;
  const tt = await src.fetchPosts(trap, "tiktok", { limit: 30 });
  const ig = await src.fetchPosts(trap, "instagram");
  const m = await src.fetchMetrics(trap, "tiktok");
  assert(tt.length > 0 && tt.every((p) => p.source === "demo" && p.externalId.startsWith("demo-trap/post/")), "bad tiktok posts");
  return `tiktok ${tt.length} posts (top ${Math.max(...tt.map((p) => p.views ?? 0))} views), instagram ${ig.length}, metrics ${m.map((x) => `${x.metric}=${x.value}`).join(" ")}`;
});

await check("shadow artist posts", async () => {
  const p = await getSocialSources()[0]!.fetchPosts(shadow, "tiktok");
  const m = await getSocialSources()[0]!.fetchMetrics(shadow, "tiktok");
  return `${p.length} posts, ${m.map((x) => `${x.metric}=${x.value}`).join(" ")}`;
});

await check("non-demo artist gets no data", async () => {
  const p = await getSocialSources()[0]!.fetchPosts(stranger, "tiktok");
  const l = await getListenersSource().monthlyListeners(stranger);
  assert(p.length === 0 && l === null, "invented data for a real artist");
  return "[] posts, null listeners";
});

await check("listeners", async () => {
  const l = await getListenersSource().monthlyListeners(trap);
  assert(l?.metric === "monthly_listeners", "no listeners");
  return `trap ${l.value} (${l.source})`;
});

await check("trends", async () => {
  const t = await getTrendSource().fetchTrends({ region: "RO", genres: ["Trap"] });
  assert(t.length > 0 && t.every((x) => x.source === "demo"), "no trends");
  return `${t.length} items, e.g. ${t[0]!.name}`;
});

await check("demo publish → posted after 2 s", async () => {
  const provider = getPostingProvider();
  const profile = await provider.ensureProfile({ artistId: trap.artistId, name: "NOVAC", providerProfileId: "demo-profile-trap" });
  const accounts = await provider.listAccounts(profile);
  const connect = await provider.connectUrl(profile, "tiktok", "http://localhost:3000/x");
  const res = await provider.publish({
    plannedPostId: "pp-1",
    caption: "beton.",
    hashtags: ["trap"],
    mediaPath: "/nonexistent.mp4",
    mime: "video/mp4",
    platforms: [{ platform: "tiktok", accountId: "demo-trap-tiktok" }, { platform: "instagram", accountId: "demo-trap-instagram" }],
  });
  const before = await provider.getPublishState(res.providerPostId);
  assert(before.every((s) => s.status === "publishing"), "posted too early");
  await new Promise((r) => setTimeout(r, 2_100));
  const after = await provider.getPublishState(res.providerPostId);
  assert(after.every((s) => s.status === "posted" && s.url), "not posted after 2 s");
  return `profile=${profile}, accounts=[${accounts.map((a) => a.platform)}], connect=${connect}, then ${after.map((s) => `${s.platform}:${s.status} ${s.url}`).join(", ")}`;
});

await check("zernio status map + id encoding", () => {
  assert(mapZernioStatus("uploading") === "publishing" && mapZernioStatus("published") === "posted" && mapZernioStatus("cancelled") === "failed", "status map");
  const enc = encodePostId("abc123", [{ platform: "tiktok", reason: "consent" }]);
  const dec = decodePostId(enc);
  assert(dec.id === "abc123" && dec.preFailed[0]?.platform === "tiktok", "id encoding");
  assert(decodePostId(encodePostId(null, [{ platform: "tiktok", reason: "consent" }])).id === null, "none id");
  return `${enc} round-trips`;
});

await check("zernio webhook signature", () => {
  const body = '{"id":"evt_1","event":"post.published"}';
  const sig = createHmac("sha256", "s3cret").update(body).digest("hex");
  assert(verifyZernioSignature(body, sig, "s3cret"), "valid rejected");
  assert(!verifyZernioSignature(body, sig, "other"), "wrong secret accepted");
  assert(!verifyZernioSignature(body + " ", sig, "s3cret"), "tampered body accepted");
  assert(!verifyZernioSignature(body, null, "s3cret") && !verifyZernioSignature(body, sig, ""), "missing values accepted");
  return "valid ok, wrong secret / tampered / missing rejected";
});

await check("live normalizers (doc-shaped samples)", () => {
  const now = new Date();
  const tt = normalizeTikTok({ aweme_id: "7470969622276164906", desc: "studio iar", create_time: Math.floor(Date.now() / 1000) - 3600, statistics: { play_count: 1200, digg_count: 90, comment_count: 4, share_count: 2 }, music: { title: "Beton" }, video: { cover: { url_list: ["https://x/c.jpg"] } } }, "novac.wav", now);
  const ig = normalizeInstagram({ id: "1_2", code: "ABC", taken_at: Math.floor(Date.now() / 1000), caption: { text: "live" }, like_count: 10, comment_count: 1 }, now);
  const z = normalizeAnalyticsPost({ _id: "65f1", latePostId: null, platform: "instagram", publishedAt: now.toISOString(), platformPostUrl: "https://ig/p/1", analytics: { likes: 312, comments: 41, impressions: 4210, reach: 3105 } }, now);
  assert(tt?.views === 1200 && tt.sound === "Beton", "tiktok");
  assert(ig?.views === null && ig.url === "https://www.instagram.com/p/ABC/", "instagram (photo has no views)");
  assert(z?.views === null && z.likes === 312, "zernio analytics (impressions are not views)");
  assert(views7d({ posts: [tt], coversWeek: true }, now) === 1200 && views7d({ posts: [tt], coversWeek: false }, now) === null, "views7d");
  return "tiktok/instagram/zernio rows normalized; missing → null";
});

await check("demo cover", async () => {
  const img = await getCoverGenerators().at(-1)!.generate("dark neon", { title: "Beton", seed: 1 });
  return `${img.mime}, ${img.bytes.byteLength} bytes`;
});

await check("push sender without VAPID", async () => {
  const s = getPushSender();
  if (s.enabled) return "VAPID configured (not sending anything in this check)";
  const r = await s.send({ endpoint: "https://example.invalid", keys: { p256dh: "x", auth: "y" } }, { id: "1", title: "t", body: "b", url: "/" });
  assert(r === "failed", "should be failed");
  return "disabled, send → failed (no throw)";
});

for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}: ${r.info}`);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(0);

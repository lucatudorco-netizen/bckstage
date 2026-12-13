import type { Platform } from "../contracts";
import { arr, date, IntegrationError, isObj, num, requestJson, requireEnv, seconds, str, TtlCache } from "./http";
import type { ArtistRef, NormalizedMetric, NormalizedPost, SocialSource, TrendItem, TrendSource } from "./types";

export const SCRAPECREATORS_BASE = "https://api.scrapecreators.com";
const MAX_PAGES = 10;
const YEAR_MS = 365 * 86_400_000;
const WEEK_MS = 7 * 86_400_000;

async function sc<T>(label: string, path: string, params: Record<string, string>): Promise<T> {
  const key = requireEnv("scrapecreators", "SCRAPECREATORS_API_KEY");
  const res = await requestJson<T>("scrapecreators", label, `${SCRAPECREATORS_BASE}${path}?${new URLSearchParams(params)}`, {
    headers: { "x-api-key": key },
    timeoutMs: 30_000,
    retries: 1,
  });
  return res.body;
}

const cleanHandle = (h: string) => h.trim().replace(/^@/, "");

/** Spoken words of a TikTok video (auto captions), as plain text. Costs one credit. */
export async function tiktokTranscript(url: string): Promise<string | null> {
  const body = await sc<Record<string, unknown>>("GET /v1/tiktok/video/transcript", "/v1/tiktok/video/transcript", { url });
  const vtt = str(body?.transcript);
  return vtt ? vttToText(vtt) : null;
}

/** The raw WebVTT of a TikTok video (keeps the timings), or null. */
export async function tiktokTranscriptVtt(url: string): Promise<string | null> {
  const body = await sc<Record<string, unknown>>("GET /v1/tiktok/video/transcript", "/v1/tiktok/video/transcript", { url });
  return str(body?.transcript) ?? null;
}

export type Cue = { start: number; end: number; text: string };

const ENTITIES: Record<string, string> = { "&gt;": ">", "&lt;": "<", "&amp;": "&", "&nbsp;": " ", "&quot;": '"', "&#39;": "'", "&apos;": "'" };
/** Subtitle text without HTML entities or ">>" speaker marks. */
export const cleanCueText = (t: string) =>
  t
    .replace(/&(gt|lt|amp|nbsp|quot|apos|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/^\s*>>\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

const vttTime = (t: string) => {
  const parts = t.trim().replace(",", ".").split(":").map(Number);
  return parts.reduce((acc, p) => acc * 60 + (Number.isFinite(p) ? p : 0), 0);
};

/** WebVTT → timed cues, without tags and without the rolling duplicates of auto-subs. */
export function vttToCues(vtt: string): Cue[] {
  const cues: Cue[] = [];
  const blocks = vtt.replace(/\r/g, "").split(/\n\n+/);
  for (const b of blocks) {
    const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => l.includes("-->"));
    if (ti < 0) continue;
    const [a, z] = lines[ti]!.split("-->");
    const joined = lines
      .slice(ti + 1)
      .map((l) => l.replace(/<[^>]+>/g, "").trim())
      .filter(Boolean)
      .join(" ");
    const text = cleanCueText(joined);
    if (!text) continue;
    const start = vttTime(a!);
    const end = vttTime(z!.trim().split(/\s+/)[0]!);
    const prev = cues.at(-1);
    if (prev && (prev.text === text || prev.text.endsWith(text))) {
      prev.end = Math.max(prev.end, end);
      continue;
    }
    if (prev && text.startsWith(prev.text + " ")) {
      cues.push({ start: prev.end, end, text: text.slice(prev.text.length + 1) });
      continue;
    }
    cues.push({ start, end, text });
  }
  return cues;
}

export const cuesToText = (cues: Cue[]) => {
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return cues.map((c) => `[${fmt(c.start)}] ${cleanCueText(c.text)}`).join("\n");
};

export function vttToText(vtt: string): string {
  const lines = vtt
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l !== "WEBVTT" && !/-->/.test(l) && !/^\d+$/.test(l) && !/^(Kind|Language|NOTE)\b/.test(l))
    .map((l) => l.replace(/<[^>]+>/g, ""));
  const out: string[] = [];
  for (const l of lines) if (out.at(-1) !== l) out.push(l);
  return out.join(" ").replace(/\s+/g, " ").trim();
}

type Recent = { posts: NormalizedPost[]; /** True when the fetched posts reach back at least 7 days (or the profile has no more). */ coversWeek: boolean };

export function normalizeTikTok(raw: unknown, handle: string, capturedAt: Date): NormalizedPost | null {
  if (!isObj(raw)) return null;
  const id = str(raw.aweme_id) ?? (typeof raw.aweme_id === "number" ? String(raw.aweme_id) : null);
  const postedAt = date(raw.create_time);
  if (!id || !postedAt) return null;
  const s = isObj(raw.statistics) ? raw.statistics : {};
  const music = isObj(raw.music) ? raw.music : {};
  const video = isObj(raw.video) ? raw.video : {};
  const cover = isObj(video.cover) ? arr(video.cover.url_list) : [];
  return {
    platform: "tiktok",
    externalId: id,
    url: str(raw.share_url) ?? str(raw.url) ?? `https://www.tiktok.com/@${handle}/video/${id}`,
    caption: str(raw.desc) ?? "",
    coverUrl: str(cover[0]),
    postedAt,
    views: num(s.play_count),
    likes: num(s.digg_count),
    comments: num(s.comment_count),
    shares: num(s.share_count),
    sound: str(music.title),
    durationSec: seconds(video.duration, "auto") ?? seconds(raw.duration, "auto"),
    source: "tiktok_scrape",
    capturedAt,
  };
}

export function normalizeInstagram(raw: unknown, capturedAt: Date): NormalizedPost | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id) ?? str(raw.pk);
  const postedAt = date(raw.taken_at);
  if (!id || !postedAt) return null;
  const code = str(raw.code);
  const caption = isObj(raw.caption) ? str(raw.caption.text) : null;
  const images = isObj(raw.image_versions2) ? arr(raw.image_versions2.candidates) : [];
  const firstImage = images.find(isObj);
  return {
    platform: "instagram",
    externalId: id,
    url: str(raw.url) ?? (code ? `https://www.instagram.com/p/${code}/` : null),
    caption: caption ?? "",
    coverUrl: firstImage ? str(firstImage.url) : null,
    postedAt,
    views: num(raw.play_count) ?? num(raw.ig_play_count),
    likes: num(raw.like_count),
    comments: num(raw.comment_count),
    shares: null,
    sound: null,
    durationSec: seconds(raw.video_duration),
    source: "instagram_scrape",
    capturedAt,
  };
}

export function views7d(recent: Recent, now: Date): number | null {
  if (!recent.coversWeek) return null;
  const week = recent.posts.filter((p) => now.getTime() - p.postedAt.getTime() <= WEEK_MS);
  if (week.some((p) => p.views === null)) return null;
  return week.reduce((s, p) => s + (p.views ?? 0), 0);
}

export class ScrapeCreatorsSource implements SocialSource, TrendSource {
  readonly name = "scrapecreators";
  readonly platforms: Platform[] = ["tiktok", "instagram"];
  private cache = new TtlCache<Recent>(10 * 60_000);

  private recent(platform: "tiktok" | "instagram", handle: string, limit: number): Promise<Recent> {
    const want = Math.max(limit, 30);
    return this.cache.get(`${platform}:${handle}:${want}`, () => (platform === "tiktok" ? this.tiktokPosts(handle, want) : this.instagramPosts(handle, want)));
  }

  private async tiktokPosts(handle: string, limit: number): Promise<Recent> {
    const capturedAt = new Date();
    const posts: NormalizedPost[] = [];
    let cursor: string | null = null;
    let hasMore = true;
    for (let page = 0; page < MAX_PAGES && hasMore && posts.length < limit; page++) {
      const params: Record<string, string> = { handle, sort_by: "latest" };
      if (cursor) params.max_cursor = cursor;
      const body = await sc<Record<string, unknown>>("GET /v3/tiktok/profile/videos", "/v3/tiktok/profile/videos", params);
      let pageOldest = Date.now();
      for (const raw of arr(body?.aweme_list)) {
        const p = normalizeTikTok(raw, handle, capturedAt);
        if (p && !posts.some((x) => x.externalId === p.externalId)) posts.push(p);
        if (p && !(isObj(raw) && raw.is_top)) pageOldest = Math.min(pageOldest, p.postedAt.getTime());
      }
      hasMore = body?.has_more === 1 || body?.has_more === true;
      cursor = str(body?.max_cursor) ?? (typeof body?.max_cursor === "number" ? String(body.max_cursor) : null);
      if (!cursor) hasMore = false;
      if (Date.now() - pageOldest > YEAR_MS && posts.length >= 30) break;
    }
    return this.finish(posts, hasMore);
  }

  private async instagramPosts(handle: string, limit: number): Promise<Recent> {
    const capturedAt = new Date();
    const posts: NormalizedPost[] = [];
    let cursor: string | null = null;
    let hasMore = true;
    for (let page = 0; page < MAX_PAGES && hasMore && posts.length < limit; page++) {
      const params: Record<string, string> = { handle };
      if (cursor) params.next_max_id = cursor;
      const body = await sc<Record<string, unknown>>("GET /v2/instagram/user/posts", "/v2/instagram/user/posts", params);
      for (const raw of arr(body?.items)) {
        const p = normalizeInstagram(raw, capturedAt);
        if (p && !posts.some((x) => x.externalId === p.externalId)) posts.push(p);
      }
      hasMore = body?.more_available === true;
      cursor = str(body?.next_max_id);
      if (!cursor) hasMore = false;
    }
    return this.finish(posts, hasMore);
  }

  private finish(posts: NormalizedPost[], hasMore: boolean): Recent {
    posts.sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
    const oldest = posts.at(-1)?.postedAt.getTime();
    const coversWeek = !hasMore || (oldest !== undefined && Date.now() - oldest > WEEK_MS);
    return { posts, coversWeek };
  }

  async fetchPosts(artist: ArtistRef, platform: Platform, opts?: { limit?: number }): Promise<NormalizedPost[]> {
    if (platform !== "tiktok" && platform !== "instagram") return [];
    const handle = artist.handles[platform];
    if (!handle) return [];
    const limit = opts?.limit ?? 30;
    const recent = await this.recent(platform, cleanHandle(handle), limit);
    return recent.posts.slice(0, limit);
  }

  async fetchMetrics(artist: ArtistRef, platform: Platform): Promise<NormalizedMetric[]> {
    if (platform !== "tiktok" && platform !== "instagram") return [];
    const raw = artist.handles[platform];
    if (!raw) return [];
    const handle = cleanHandle(raw);
    const source = platform === "tiktok" ? "tiktok_scrape" : "instagram_scrape";
    const out: NormalizedMetric[] = [];

    const [profile, recent] = await Promise.allSettled([
      platform === "tiktok"
        ? sc<Record<string, unknown>>("GET /v1/tiktok/profile", "/v1/tiktok/profile", { handle })
        : sc<Record<string, unknown>>("GET /v1/instagram/profile", "/v1/instagram/profile", { handle }),
      this.recent(platform, handle, 30),
    ]);

    if (profile.status === "fulfilled") {
      const capturedAt = new Date();
      const body = profile.value ?? {};
      let followers: number | null = null;
      if (platform === "tiktok") {
        const stats = isObj(body.stats) ? body.stats : isObj(body.userInfo) && isObj(body.userInfo.stats) ? body.userInfo.stats : {};
        followers = num(stats.followerCount);
      } else {
        const data = isObj(body.data) ? body.data : {};
        const user = isObj(data.user) ? data.user : {};
        followers = isObj(user.edge_followed_by) ? num(user.edge_followed_by.count) : null;
      }
      if (followers !== null) out.push({ platform, metric: "followers", subject: null, value: followers, source, capturedAt });
    }
    if (recent.status === "fulfilled") {
      const now = new Date();
      const v = views7d(recent.value, now);
      if (v !== null) out.push({ platform, metric: "views_7d", subject: null, value: v, source, capturedAt: recent.value.posts[0]?.capturedAt ?? now });
    }
    if (profile.status === "rejected" && recent.status === "rejected") throw profile.reason;
    return out;
  }

  async fetchTrends(opts: { region: string; genres: string[] }): Promise<TrendItem[]> {
    const region = /^[A-Za-z]{2}$/.test(opts.region) ? opts.region.toUpperCase() : "US";
    const body = await sc<Record<string, unknown>>("GET /v1/tiktok/get-trending-feed", "/v1/tiktok/get-trending-feed", { region });
    const capturedAt = new Date();
    const tags = new Map<string, number>();
    const sounds = new Map<string, number>();
    for (const raw of arr(body?.aweme_list)) {
      if (!isObj(raw)) continue;
      const desc = str(raw.desc) ?? "";
      for (const m of desc.matchAll(/#([\p{L}\p{N}_]{2,40})/gu)) {
        const tag = m[1]!.toLowerCase();
        if (!GENERIC_TAGS.has(tag)) tags.set(tag, (tags.get(tag) ?? 0) + 1);
      }
      const music = isObj(raw.music) ? raw.music : null;
      const title = music ? str(music.title) : null;
      if (title && !/^original sound/i.test(title)) sounds.set(title, (sounds.get(title) ?? 0) + 1);
    }
    if (!tags.size && !sounds.size && !arr(body?.aweme_list).length) {
      throw new IntegrationError({ provider: "scrapecreators", code: "bad_response", detail: "trending feed empty" });
    }
    const top = (m: Map<string, number>, n: number) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
    return [
      ...top(tags, 15).map(([tag]) => ({
        platform: "tiktok" as const,
        kind: "hashtag" as const,
        name: `#${tag}`,
        genre: null,
        growth: null,
        url: `https://www.tiktok.com/tag/${encodeURIComponent(tag)}`,
        source: "tiktok_scrape" as const,
        capturedAt,
      })),
      ...top(sounds, 10).map(([title]) => ({
        platform: "tiktok" as const,
        kind: "sound" as const,
        name: title,
        genre: null,
        growth: null,
        url: null,
        source: "tiktok_scrape" as const,
        capturedAt,
      })),
    ];
  }
}

const GENERIC_TAGS = new Set(["fyp", "foryou", "foryoupage", "fy", "viral", "trending", "xyzbca", "tiktok", "parati", "pourtoi", "fürdich", "fypシ"]);

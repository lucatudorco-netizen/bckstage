/**
 * Apify actors via the synchronous run endpoint. TikTok/Instagram runs are slow
 * (up to 300 s): daily cron only. The Spotify actor answers in ~6 s, so monthly
 * listeners also run during onboarding analysis, with a 45 s limit.
 *
 * Docs (read 2026-12-12):
 *   - API auth + base:   https://docs.apify.com/api/v2 (`Authorization: Bearer <token>`, `/v2/actors/` prefix;
 *                        `/v2/acts/` is deprecated but still works)
 *   - Run sync:          https://docs.apify.com/api/v2/act-run-sync-get-dataset-items-post
 *                        (POST, body = actor input, 201 + JSON array; >300 s → 408 run-timeout-exceeded)
 *   - Spotify actor:     https://apify.com/automation-lab/spotify-scraper (input mode/urls/maxResults;
 *                        artist item: type, id, url, monthlyListeners, followers, scrapedAt)
 *   - TikTok actor:      https://apify.com/clockworks/tiktok-scraper (profiles[], resultsPerPage, profileSorting;
 *                        item: id, text, createTimeISO, playCount, diggCount, commentCount, shareCount,
 *                        webVideoUrl, musicMeta.musicName, authorMeta.fans, videoMeta.coverUrl)
 *   - Instagram actor:   https://apify.com/apify/instagram-scraper (directUrls, resultsType, resultsLimit;
 *                        post item: id, shortCode, caption, url, timestamp, likesCount, commentsCount,
 *                        videoPlayCount, displayUrl; details item: followersCount)
 *
 * Cost (Free plan): Spotify ≈ $0.005 start + $0.00305 per artist ≈ $0.008 per artist;
 * TikTok ≈ $1.70-3.70 / 1k results (~$0.05-0.11 for 30 posts); Instagram $2.70 / 1k
 * (~$0.08 for 30 posts + $0.003 for the profile). Free credit: $5/month.
 */
import type { Platform } from "../contracts";
import { arr, date, IntegrationError, isObj, num, requestJson, requireEnv, seconds, str } from "./http";
import type { ArtistRef, ListenersSource, NormalizedMetric, NormalizedPost, SocialSource, SpotifyTrack } from "./types";

export const APIFY_BASE = "https://api.apify.com/v2";
export const APIFY_ACTORS = {
  spotify: "automation-lab~spotify-scraper",
  tiktok: "clockworks~tiktok-scraper",
  instagram: "apify~instagram-scraper",
} as const;
/** The run-sync endpoint gives up after 300 s (408). */
const RUN_TIMEOUT_S = 300;

/** Runs an actor and returns its dataset items. No retries: every run costs money. */
export async function runActor(actor: string, input: unknown, opts: { maxItems?: number; timeoutS?: number } = {}): Promise<unknown[]> {
  const timeoutS = Math.min(opts.timeoutS ?? RUN_TIMEOUT_S, RUN_TIMEOUT_S);
  const token = requireEnv("apify", "APIFY_TOKEN");
  const q = new URLSearchParams({ timeout: String(timeoutS), format: "json", clean: "true" });
  if (opts.maxItems) q.set("maxItems", String(opts.maxItems));
  const res = await requestJson<unknown>("apify", `POST run-sync ${actor}`, `${APIFY_BASE}/actors/${actor}/run-sync-get-dataset-items?${q}`, {
    method: "POST",
    json: input,
    headers: { authorization: `Bearer ${token}` },
    timeoutMs: (timeoutS + 20) * 1000,
    retries: 1, // only 429 (refused, nothing ran) is retried for non-idempotent calls
    idempotent: false,
  });
  if (!Array.isArray(res.body)) throw new IntegrationError({ provider: "apify", code: "bad_response", detail: `${actor}: not an array` });
  return res.body;
}

/** Spotify monthly listeners. Manual entry stays the fallback when this breaks. */
export class ApifyListenersSource implements ListenersSource {
  /** `timeoutS`: shorter run limit for interactive flows (onboarding); the cron uses the default 300 s. */
  constructor(private opts: { timeoutS?: number } = {}) {}

  async monthlyListeners(artist: ArtistRef): Promise<NormalizedMetric | null> {
    const item = await this.artistItem(artist);
    const value = item ? num(item.monthlyListeners) : null;
    if (!item || value === null) return null;
    return { platform: "spotify", metric: "monthly_listeners", subject: null, value, source: "spotify_scrape", capturedAt: date(item.scrapedAt) ?? new Date() };
  }

  /** Top tracks from the same actor run (cached), with cover art from Spotify's public oEmbed. */
  async topTracks(artist: ArtistRef): Promise<SpotifyTrack[]> {
    const item = await this.artistItem(artist);
    if (!item) return [];
    const capturedAt = date(item.scrapedAt) ?? new Date();
    const tracks = arr(item.topTracks)
      .filter(isObj)
      .map((t, i) => ({ trackId: str(t.trackId), title: str(t.title), playCount: num(t.playCount), rank: i + 1 }))
      .filter((t): t is { trackId: string; title: string; playCount: number; rank: number } => !!t.trackId && !!t.title && t.playCount !== null)
      .slice(0, 5);
    return Promise.all(
      tracks.map(async (t) => {
        const url = `https://open.spotify.com/track/${t.trackId}`;
        return { ...t, url, coverUrl: await spotifyCover(url), capturedAt };
      }),
    );
  }

  /** One actor run per artist for a few minutes: listeners and top tracks share it. */
  private artistItem(artist: ArtistRef): Promise<Record<string, unknown> | null> {
    const id = artist.spotifyArtistId?.trim();
    if (!id || id.startsWith("demo-") || !/^[A-Za-z0-9]{10,40}$/.test(id)) return Promise.resolve(null);
    const hit = artistRuns.get(id);
    if (hit && Date.now() - hit.at < 5 * 60_000) return hit.run;
    const run = runActor(
      APIFY_ACTORS.spotify,
      { mode: "urls", urls: [`https://open.spotify.com/artist/${id}`], maxResults: 1, includeDiscography: false },
      { maxItems: 1, timeoutS: this.opts.timeoutS },
    ).then((items) => items.filter(isObj).find((i) => i.type === "artist" && (str(i.id) === id || !i.id)) ?? items.filter(isObj).find((i) => i.type === "artist") ?? null);
    artistRuns.set(id, { at: Date.now(), run });
    run.catch(() => artistRuns.delete(id));
    return run;
  }
}

const artistRuns = new Map<string, { at: number; run: Promise<Record<string, unknown> | null> }>();

/** Cover art for a track: Spotify's public oEmbed (no key). Null when it doesn't answer. */
async function spotifyCover(trackUrl: string): Promise<string | null> {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(trackUrl)}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const body = (await res.json()) as { thumbnail_url?: unknown };
    return typeof body.thumbnail_url === "string" ? body.thumbnail_url : null;
  } catch {
    return null;
  }
}

/** Daily TikTok/Instagram via Apify (cheaper per post at volume, but minutes per run). */
export class ApifySocialSource implements SocialSource {
  readonly name = "apify";
  readonly platforms: Platform[] = ["tiktok", "instagram"];

  async fetchPosts(artist: ArtistRef, platform: Platform, opts?: { limit?: number }): Promise<NormalizedPost[]> {
    const handle = artist.handles[platform]?.trim().replace(/^@/, "");
    if (!handle) return [];
    const limit = Math.min(opts?.limit ?? 30, 50);
    const capturedAt = new Date();
    if (platform === "tiktok") {
      const items = await runActor(
        APIFY_ACTORS.tiktok,
        { profiles: [handle], resultsPerPage: limit, profileScrapeSections: ["videos"], profileSorting: "latest", shouldDownloadVideos: false },
        { maxItems: limit },
      );
      return items.map((i) => normalizeApifyTikTok(i, capturedAt)).filter((p): p is NormalizedPost => !!p);
    }
    if (platform === "instagram") {
      const items = await runActor(
        APIFY_ACTORS.instagram,
        { directUrls: [`https://www.instagram.com/${handle}/`], resultsType: "posts", resultsLimit: limit },
        { maxItems: limit },
      );
      return items.map((i) => normalizeApifyInstagram(i, capturedAt)).filter((p): p is NormalizedPost => !!p);
    }
    return [];
  }

  async fetchMetrics(artist: ArtistRef, platform: Platform): Promise<NormalizedMetric[]> {
    const handle = artist.handles[platform]?.trim().replace(/^@/, "");
    if (!handle) return [];
    if (platform === "tiktok") {
      // authorMeta.fans comes with every video item: one cheap run with a single result.
      const items = await runActor(
        APIFY_ACTORS.tiktok,
        { profiles: [handle], resultsPerPage: 1, profileScrapeSections: ["videos"], profileSorting: "latest", shouldDownloadVideos: false },
        { maxItems: 1 },
      );
      const first = items.find(isObj);
      const fans = first && isObj(first.authorMeta) ? num(first.authorMeta.fans) : null;
      return fans === null ? [] : [{ platform, metric: "followers", subject: null, value: fans, source: "tiktok_scrape", capturedAt: new Date() }];
    }
    if (platform === "instagram") {
      const items = await runActor(
        APIFY_ACTORS.instagram,
        { directUrls: [`https://www.instagram.com/${handle}/`], resultsType: "details", resultsLimit: 1 },
        { maxItems: 1 },
      );
      const first = items.find(isObj);
      const followers = first ? num(first.followersCount) : null;
      return followers === null ? [] : [{ platform, metric: "followers", subject: null, value: followers, source: "instagram_scrape", capturedAt: new Date() }];
    }
    return [];
  }
}

export function normalizeApifyTikTok(raw: unknown, capturedAt: Date): NormalizedPost | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id);
  const postedAt = date(raw.createTimeISO);
  if (!id || !postedAt) return null;
  const music = isObj(raw.musicMeta) ? raw.musicMeta : {};
  const video = isObj(raw.videoMeta) ? raw.videoMeta : {};
  return {
    platform: "tiktok",
    externalId: id,
    url: str(raw.webVideoUrl),
    caption: str(raw.text) ?? "",
    coverUrl: str(video.coverUrl),
    postedAt,
    views: num(raw.playCount),
    likes: num(raw.diggCount),
    comments: num(raw.commentCount),
    shares: num(raw.shareCount),
    sound: str(music.musicName),
    durationSec: seconds(video.duration),
    source: "tiktok_scrape",
    capturedAt,
  };
}

export function normalizeApifyInstagram(raw: unknown, capturedAt: Date): NormalizedPost | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id);
  const postedAt = date(raw.timestamp);
  if (!id || !postedAt) return null;
  return {
    platform: "instagram",
    externalId: id,
    url: str(raw.url) ?? (str(raw.shortCode) ? `https://www.instagram.com/p/${raw.shortCode}/` : null),
    caption: str(raw.caption) ?? "",
    coverUrl: str(raw.displayUrl),
    postedAt,
    views: num(raw.videoPlayCount),
    likes: num(raw.likesCount),
    comments: num(raw.commentsCount),
    shares: null,
    sound: null,
    durationSec: seconds(raw.videoDuration),
    source: "instagram_scrape",
    capturedAt,
  };
}

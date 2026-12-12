import type { Platform } from "../contracts";
import { arr, date, isObj, isoDurationSeconds, num, requestJson, requireEnv, str, TtlCache } from "./http";
import type { ArtistRef, NormalizedMetric, NormalizedPost, SocialSource } from "./types";

export const YOUTUBE_BASE = "https://youtube.googleapis.com/youtube/v3";

type Channel = { id: string; uploads: string | null; subscribers: number | null };

async function yt<T>(label: string, path: string, params: Record<string, string>): Promise<T> {
  const key = requireEnv("youtube", "YOUTUBE_API_KEY");
  const res = await requestJson<T>("youtube", label, `${YOUTUBE_BASE}${path}?${new URLSearchParams({ ...params, key })}`, { timeoutMs: 15_000 });
  return res.body;
}

export function youtubeChannelRef(input: string): string {
  const t = input.trim();
  const url = /youtube\.com\/(?:channel\/(UC[\w-]{22})|(@[\w.-]+))/i.exec(t);
  if (url) return url[1] ?? url[2]!;
  return t.replace(/[/?#].*$/, "");
}

export class YouTubeSource implements SocialSource {
  readonly name = "youtube";
  readonly platforms: Platform[] = ["youtube"];
  private channels = new TtlCache<Channel | null>(10 * 60_000);

  private channel(handle: string): Promise<Channel | null> {
    const h = youtubeChannelRef(handle);
    return this.channels.get(h.toLowerCase(), async () => {
      const filter: Record<string, string> = /^UC[\w-]{22}$/.test(h) ? { id: h } : { forHandle: h.startsWith("@") ? h : `@${h}` };
      const body = await yt<{ items?: unknown[] }>("GET channels", "/channels", { part: "contentDetails,statistics", ...filter });
      const item = arr(body?.items).find(isObj);
      if (!item) return null;
      const details = isObj(item.contentDetails) && isObj(item.contentDetails.relatedPlaylists) ? item.contentDetails.relatedPlaylists : {};
      const stats = isObj(item.statistics) ? item.statistics : {};
      return {
        id: str(item.id) ?? h,
        uploads: str(details.uploads),
        subscribers: stats.hiddenSubscriberCount === true ? null : num(stats.subscriberCount),
      };
    });
  }

  async fetchPosts(artist: ArtistRef, platform: Platform, opts?: { limit?: number }): Promise<NormalizedPost[]> {
    if (platform !== "youtube" || !artist.handles.youtube) return [];
    const ch = await this.channel(artist.handles.youtube);
    if (!ch?.uploads) return [];
    const limit = Math.min(Math.max(opts?.limit ?? 30, 1), 50);
    const list = await yt<{ items?: unknown[] }>("GET playlistItems", "/playlistItems", {
      part: "contentDetails",
      playlistId: ch.uploads,
      maxResults: String(limit),
    });
    const ids = arr(list?.items)
      .map((i) => (isObj(i) && isObj(i.contentDetails) ? str(i.contentDetails.videoId) : null))
      .filter((v): v is string => !!v);
    if (!ids.length) return [];
    const videos = await yt<{ items?: unknown[] }>("GET videos", "/videos", { part: "snippet,statistics,contentDetails", id: ids.join(",") });
    const capturedAt = new Date();
    const out: NormalizedPost[] = [];
    for (const v of arr(videos?.items)) {
      if (!isObj(v)) continue;
      const id = str(v.id);
      const snippet = isObj(v.snippet) ? v.snippet : {};
      const postedAt = date(snippet.publishedAt);
      if (!id || !postedAt) continue;
      const stats = isObj(v.statistics) ? v.statistics : {};
      const details = isObj(v.contentDetails) ? v.contentDetails : {};
      const thumbs = isObj(snippet.thumbnails) ? snippet.thumbnails : {};
      const thumb = [thumbs.high, thumbs.medium, thumbs.default].find(isObj);
      out.push({
        platform: "youtube",
        externalId: id,
        url: `https://www.youtube.com/watch?v=${id}`,
        caption: str(snippet.title) ?? "",
        coverUrl: thumb ? str(thumb.url) : null,
        postedAt,
        views: num(stats.viewCount),
        likes: num(stats.likeCount),
        comments: num(stats.commentCount),
        shares: null,
        sound: null,
        durationSec: isoDurationSeconds(details.duration),
        source: "youtube_api",
        capturedAt,
      });
    }
    return out.sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  }

  async fetchMetrics(artist: ArtistRef, platform: Platform): Promise<NormalizedMetric[]> {
    if (platform !== "youtube" || !artist.handles.youtube) return [];
    const ch = await this.channel(artist.handles.youtube);
    if (!ch || ch.subscribers === null) return [];
    return [{ platform: "youtube", metric: "subscribers", subject: null, value: ch.subscribers, source: "youtube_api", capturedAt: new Date() }];
  }
}

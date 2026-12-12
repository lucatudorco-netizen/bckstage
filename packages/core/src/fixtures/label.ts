import type { Platform } from "../contracts";

/**
 * Demo label (P0 card): 100 seats; the 3 demo artists plus 5 "shadow"
 * artists so the roster and Breakout Radar have something to show.
 */
export const demoLabel = {
  id: "demo-label",
  name: "Nocturn Records",
  slug: "nocturn-records",
  seats: 100,
  admin: { id: "demo-user-label", name: "Andrei Pop", email: "label@demo.bckstage.local" },
};

export type ShadowShape = "breakout" | "steady" | "flat" | "cooling";

export type ShadowArtistFixture = {
  key: string;
  name: string;
  genre: string;
  city: string;
  mainPlatform: Platform;
  /** Followers on the main platform today. */
  followers: number;
  /** Spotify monthly listeners today. */
  listeners: number;
  shape: ShadowShape;
  postsPerWeek: number;
  /** Days since the last post (to show "quiet" artists in the roster). */
  lastPostDaysAgo: number;
  formats: string[];
};

export const shadowArtists: ShadowArtistFixture[] = [
  { key: "shadow-1", name: "Lia Sorin", genre: "Indie pop", city: "Cluj-Napoca", mainPlatform: "tiktok", followers: 7_800, listeners: 9_400, shape: "breakout", postsPerWeek: 5, lastPostDaysAgo: 0, formats: ["bedroom_cover", "fan_talk"] },
  { key: "shadow-2", name: "Kapa", genre: "Drill", city: "Bucharest", mainPlatform: "tiktok", followers: 31_000, listeners: 27_500, shape: "steady", postsPerWeek: 3, lastPostDaysAgo: 1, formats: ["studio_snippet", "live_crew"] },
  { key: "shadow-3", name: "Delta Nouă", genre: "Alt rock", city: "Timișoara", mainPlatform: "instagram", followers: 12_400, listeners: 15_800, shape: "flat", postsPerWeek: 1.5, lastPostDaysAgo: 6, formats: ["rehearsal", "concert"] },
  { key: "shadow-4", name: "Sara Ilie", genre: "R&B", city: "Iași", mainPlatform: "instagram", followers: 21_600, listeners: 34_000, shape: "cooling", postsPerWeek: 0.7, lastPostDaysAgo: 12, formats: ["acoustic", "bts"] },
  { key: "shadow-5", name: "Tudor Velea", genre: "Electronic", city: "Brașov", mainPlatform: "tiktok", followers: 4_300, listeners: 6_100, shape: "breakout", postsPerWeek: 4, lastPostDaysAgo: 2, formats: ["dj_set_clip", "studio_snippet"] },
];

/**
 * Multiplier of today's value `daysAgo` days back, per shape. 1 = today.
 * Breakout: slow for weeks, then a sharp last week (7d slope ≫ 30d slope).
 */
export function shapeFactor(shape: ShadowShape, daysAgo: number): number {
  switch (shape) {
    case "breakout":
      return daysAgo <= 7 ? 1 - daysAgo * 0.035 : 0.755 - (daysAgo - 7) * 0.004;
    case "steady":
      return 1 - daysAgo * 0.004;
    case "flat":
      return 1 - daysAgo * 0.0005;
    case "cooling":
      return 1 + daysAgo * 0.0015 - (daysAgo > 20 ? (daysAgo - 20) * 0.003 : 0);
  }
}

/** Trend snapshots (B9 later fills these from ScrapeCreators / Apify). */
export const demoTrends: { platform: Platform; kind: "sound" | "hashtag" | "breakout_artist"; name: string; genre: string | null; growth: number; url: string | null }[] = [
  { platform: "tiktok", kind: "sound", name: "dark piano loop (original)", genre: "Trap", growth: 0.42, url: null },
  { platform: "tiktok", kind: "sound", name: "slowed 808 intro", genre: "Trap", growth: 0.18, url: null },
  { platform: "tiktok", kind: "hashtag", name: "#trapromanesc", genre: "Trap", growth: 0.09, url: "https://www.tiktok.com/tag/trapromanesc" },
  { platform: "tiktok", kind: "hashtag", name: "#acousticversion", genre: "Pop", growth: 0.27, url: "https://www.tiktok.com/tag/acousticversion" },
  { platform: "tiktok", kind: "sound", name: "piano ballad hook", genre: "Pop", growth: 0.15, url: null },
  { platform: "instagram", kind: "hashtag", name: "#folkromanesc", genre: "Folk", growth: 0.06, url: "https://www.instagram.com/explore/tags/folkromanesc/" },
  { platform: "instagram", kind: "hashtag", name: "#livesession", genre: null, growth: 0.11, url: "https://www.instagram.com/explore/tags/livesession/" },
  { platform: "tiktok", kind: "breakout_artist", name: "Lia Sorin", genre: "Indie pop", growth: 0.31, url: null },
];

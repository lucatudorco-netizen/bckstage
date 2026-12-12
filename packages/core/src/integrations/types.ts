/**
 * External services behind interfaces (plan/05-integrari.md, plan/09).
 * Each has a demo implementation; the live one is used only when
 * isLive("<name>") (LIVE_INTEGRATIONS + key, never in seeds/tests).
 * Live code never logs keys.
 */
import type { Platform, PublishPlatform, Source } from "../contracts";

/** A post as we store it in `posts` (source + capturedAt on every number). */
export type NormalizedPost = {
  platform: Platform;
  externalId: string;
  url: string | null;
  caption: string;
  coverUrl: string | null;
  postedAt: Date;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  sound: string | null;
  /** Video length in seconds, when the source gives it (optional: used by the format classifier). */
  durationSec?: number | null;
  /** Format key when the source already knows it (demo fixtures). Live posts are classified after ingest. */
  format?: string | null;
  source: Source;
  capturedAt: Date;
};

export type NormalizedMetric = {
  platform: Platform;
  /** followers | subscribers | monthly_listeners | views_7d | streams */
  metric: string;
  subject: string | null;
  value: number;
  source: Source;
  capturedAt: Date;
};

export type ArtistRef = {
  artistId: string;
  /** Demo artists get their fixture data from demo implementations. */
  demoKey: string | null;
  handles: Partial<Record<Platform, string>>;
  spotifyArtistId: string | null;
  providerProfileId: string | null;
};

/** Public data by handle (ScrapeCreators for onboarding, Apify for daily jobs, YouTube Data API). */
export interface SocialSource {
  readonly name: string;
  /** Which platforms this source can read. */
  readonly platforms: Platform[];
  fetchPosts(artist: ArtistRef, platform: Platform, opts?: { limit?: number }): Promise<NormalizedPost[]>;
  fetchMetrics(artist: ArtistRef, platform: Platform): Promise<NormalizedMetric[]>;
}

export type TrendItem = { platform: Platform; kind: "sound" | "hashtag" | "breakout_artist"; name: string; genre: string | null; growth: number | null; url: string | null; source: Source; capturedAt: Date };

export interface TrendSource {
  fetchTrends(opts: { region: string; genres: string[] }): Promise<TrendItem[]>;
}

export type ConnectedAccount = { platform: Platform; accountId: string; username: string | null; active: boolean };

export type PublishRequest = {
  /** Our planned post id: used as the idempotency key. */
  plannedPostId: string;
  caption: string;
  hashtags: string[];
  /** Absolute path of the video/image on disk. */
  mediaPath: string;
  mime: string;
  platforms: { platform: PublishPlatform; accountId: string | null }[];
  /**
   * TikTok consent, from an explicit artist checkbox in the approval UI (optional, additive).
   * Without it, or with either flag false, TikTok is marked failed and not sent.
   * `privacyLevel` defaults to what TikTok's creator-info allows (PUBLIC_TO_EVERYONE when possible);
   * `draft: true` sends to the creator's TikTok inbox instead of publishing.
   */
  tiktok?: { privacyLevel?: string; contentPreviewConfirmed: boolean; expressConsentGiven: boolean; draft?: boolean };
};

export type PlatformPublishState = {
  platform: PublishPlatform;
  status: "queued" | "publishing" | "posted" | "failed";
  externalPostId: string | null;
  url: string | null;
  error: string | null;
};

/** Zernio: connect accounts, publish, read stats. */
export interface PostingProvider {
  readonly name: "zernio" | "demo";
  /** Creates (or returns) the provider profile for an artist. */
  ensureProfile(artist: { artistId: string; name: string; providerProfileId: string | null }): Promise<string>;
  connectUrl(profileId: string, platform: PublishPlatform, redirectUrl: string): Promise<string>;
  listAccounts(profileId: string): Promise<ConnectedAccount[]>;
  /** Uploads media and creates the post on every platform. Returns a provider post id. */
  publish(req: PublishRequest): Promise<{ providerPostId: string; states: PlatformPublishState[] }>;
  /** Polls the provider for each platform's state. */
  getPublishState(providerPostId: string): Promise<PlatformPublishState[]>;
  postStats(artist: ArtistRef): Promise<NormalizedPost[]>;
  accountStats(artist: ArtistRef): Promise<NormalizedMetric[]>;
  /** Verifies a webhook signature (HMAC-SHA256 hex of the raw body). */
  verifyWebhook(rawBody: string, signature: string | null): boolean;
}

/** Spotify monthly listeners (Apify actor; manual entry stays the fallback). */
export interface ListenersSource {
  monthlyListeners(artist: ArtistRef): Promise<NormalizedMetric | null>;
  /** Spotify top tracks with play counts (same Apify run as the listeners; optional). */
  topTracks?(artist: ArtistRef): Promise<SpotifyTrack[]>;
}

export type SpotifyTrack = { trackId: string; title: string; url: string; coverUrl: string | null; playCount: number; rank: number; capturedAt: Date };

export type GeneratedImage = { bytes: Uint8Array; mime: string };

/** Album covers: Higgsfield, falling back to fal.ai, demo renders locally. */
export interface CoverGenerator {
  readonly name: "higgsfield" | "fal" | "demo";
  /** Cost in USD, when the provider can estimate it before generating. */
  estimate(prompt: string): Promise<number | null>;
  generate(prompt: string, opts: { title: string; seed: number }): Promise<GeneratedImage>;
}

export type PushPayload = { id: string; title: string; body: string; url: string };
export type PushTarget = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Web Push (VAPID). `gone` = subscription expired (404/410), delete it. */
export interface PushSender {
  readonly enabled: boolean;
  send(target: PushTarget, payload: PushPayload): Promise<"sent" | "gone" | "failed">;
}

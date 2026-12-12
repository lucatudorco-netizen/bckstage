import type { Platform, PublishPlatform, Source } from "../contracts";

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
  durationSec?: number | null;
  format?: string | null;
  source: Source;
  capturedAt: Date;
};

export type NormalizedMetric = {
  platform: Platform;
  metric: string;
  subject: string | null;
  value: number;
  source: Source;
  capturedAt: Date;
};

export type ArtistRef = {
  artistId: string;
  demoKey: string | null;
  handles: Partial<Record<Platform, string>>;
  spotifyArtistId: string | null;
  providerProfileId: string | null;
};

export interface SocialSource {
  readonly name: string;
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
  plannedPostId: string;
  caption: string;
  hashtags: string[];
  mediaPath: string;
  mime: string;
  platforms: { platform: PublishPlatform; accountId: string | null }[];
  tiktok?: { privacyLevel?: string; contentPreviewConfirmed: boolean; expressConsentGiven: boolean; draft?: boolean };
};

export type PlatformPublishState = {
  platform: PublishPlatform;
  status: "queued" | "publishing" | "posted" | "failed";
  externalPostId: string | null;
  url: string | null;
  error: string | null;
};

export interface PostingProvider {
  readonly name: "zernio" | "demo";
  ensureProfile(artist: { artistId: string; name: string; providerProfileId: string | null }): Promise<string>;
  connectUrl(profileId: string, platform: PublishPlatform, redirectUrl: string): Promise<string>;
  listAccounts(profileId: string): Promise<ConnectedAccount[]>;
  publish(req: PublishRequest): Promise<{ providerPostId: string; states: PlatformPublishState[] }>;
  getPublishState(providerPostId: string): Promise<PlatformPublishState[]>;
  postStats(artist: ArtistRef): Promise<NormalizedPost[]>;
  accountStats(artist: ArtistRef): Promise<NormalizedMetric[]>;
  verifyWebhook(rawBody: string, signature: string | null): boolean;
}

export interface ListenersSource {
  monthlyListeners(artist: ArtistRef): Promise<NormalizedMetric | null>;
  topTracks?(artist: ArtistRef): Promise<SpotifyTrack[]>;
}

export type SpotifyTrack = { trackId: string; title: string; url: string; coverUrl: string | null; playCount: number; rank: number; capturedAt: Date };

export type GeneratedImage = { bytes: Uint8Array; mime: string };

export interface CoverGenerator {
  readonly name: "higgsfield" | "fal" | "demo";
  estimate(prompt: string): Promise<number | null>;
  generate(prompt: string, opts: { title: string; seed: number }): Promise<GeneratedImage>;
}

export type PushPayload = { id: string; title: string; body: string; url: string };
export type PushTarget = { endpoint: string; keys: { p256dh: string; auth: string } };

export interface PushSender {
  readonly enabled: boolean;
  send(target: PushTarget, payload: PushPayload): Promise<"sent" | "gone" | "failed">;
}

/**
 * Demo implementations: no network, no keys. Demo artists get fixture data
 * (source "demo", shown as "Simulated"); everyone else gets an honest "no data"
 * ([] / null), never invented numbers.
 */
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Platform, PublishPlatform } from "../contracts";
import { config } from "../config";
import { demoArtists, demoTrends, generatePosts, metricSeries, shadowArtists, shapeFactor } from "../fixtures";
import type { ArtistFixture } from "../fixtures";
import type { ShadowArtistFixture } from "../fixtures/label";
import { addDays, DEFAULT_TZ, todayIn, zonedInstant } from "../lib/dates";
import { demoId, seededRandom } from "../lib/demo-id";
import { renderDemoCover } from "../video";
import { sniffImageMime } from "./http";
import type {
  ArtistRef,
  ConnectedAccount,
  CoverGenerator,
  GeneratedImage,
  ListenersSource,
  NormalizedMetric,
  NormalizedPost,
  PlatformPublishState,
  PostingProvider,
  PublishRequest,
  SocialSource,
  TrendItem,
  TrendSource,
} from "./types";

const PUBLISH_PLATFORMS: PublishPlatform[] = ["tiktok", "instagram", "youtube", "facebook"];
/** plan/06: the demo provider reports "posted" after 2 s. */
export const DEMO_PUBLISH_DELAY_MS = 2_000;

type Demo = { kind: "fixture"; key: string; fx: ArtistFixture } | { kind: "shadow"; key: string; s: ShadowArtistFixture };

/** Resolves a demo key ("trap", "shadow-1") or a demo artist id to its fixture. */
export function findDemo(keyOrId: string | null | undefined): Demo | null {
  if (!keyOrId) return null;
  for (const [key, fx] of Object.entries(demoArtists)) {
    if (keyOrId === key || keyOrId === demoId(`${key}/artist`)) return { kind: "fixture", key, fx };
  }
  for (const s of shadowArtists) {
    if (keyOrId === s.key || keyOrId === demoId(`${s.key}/artist`)) return { kind: "shadow", key: s.key, s };
  }
  return null;
}

const shadowHandles = (s: ShadowArtistFixture): Partial<Record<Platform, string>> => ({ [s.mainPlatform]: s.name.toLowerCase().replace(/[^a-z]/g, "") });
const handlesOf = (d: Demo) => (d.kind === "fixture" ? d.fx.handles : shadowHandles(d.s));

/** Mirrors seedShadowArtists in fixtures/seed.ts (same RNG sequence) so re-ingesting keeps the seeded numbers. */
function shadowPosts(s: ShadowArtistFixture, today: string, capturedAt: Date): NormalizedPost[] {
  const at = (day: string, time = "06:00") => zonedInstant(day, time, DEFAULT_TZ);
  const rand = seededRandom(`${s.key}/shadow`);
  for (let i = 0; i < 2 * 29; i++) rand(); // the seed draws 29 values per metric series (2 series) first
  const gap = Math.max(1, Math.round(7 / s.postsPerWeek));
  const out: NormalizedPost[] = [];
  for (let d = s.lastPostDaysAgo, i = 0; d < 30; d += gap, i++) {
    const format = s.formats[i % s.formats.length]!;
    const views = Math.round(s.followers * (0.25 + rand() * 0.5) * (s.shape === "breakout" && d <= 7 ? 2.2 : 1));
    out.push({
      platform: s.mainPlatform,
      externalId: `demo-${s.key}-${i}`,
      url: null,
      caption: format.replace(/_/g, " "),
      coverUrl: null,
      postedAt: at(addDays(today, -d), "19:00"),
      views,
      likes: Math.round(views * 0.08),
      comments: Math.round(views * 0.006),
      shares: Math.round(views * 0.01),
      sound: null,
      format,
      source: "demo",
      capturedAt,
    });
  }
  return out;
}

function demoPosts(d: Demo, platform: Platform, limit: number): NormalizedPost[] {
  const today = todayIn();
  const capturedAt = new Date();
  if (d.kind === "shadow") return shadowPosts(d.s, today, capturedAt).filter((p) => p.platform === platform).slice(0, limit);
  return generatePosts(d.fx, today)
    .filter((p) => p.platform === platform)
    .slice(0, limit)
    .map((p) => ({
      platform: p.platform,
      externalId: `demo-${p.key}`, // same as the seed, so ingest updates instead of duplicating
      url: p.url,
      caption: p.caption,
      coverUrl: null,
      postedAt: p.postedAt,
      views: p.views,
      likes: p.likes,
      comments: p.comments,
      shares: p.shares,
      sound: p.sound,
      format: p.format,
      source: "demo" as const,
      capturedAt,
    }));
}

function demoMetrics(d: Demo, platform: Platform): NormalizedMetric[] {
  const capturedAt = new Date();
  if (d.kind === "shadow") {
    if (platform === "spotify") return [];
    return platform === d.s.mainPlatform
      ? [{ platform, metric: "followers", subject: null, value: Math.round(d.s.followers * shapeFactor(d.s.shape, 0)), source: "demo", capturedAt }]
      : [];
  }
  const today = todayIn();
  return d.fx.metrics
    .filter((m) => m.platform === platform && m.platform !== "spotify")
    .flatMap((m) => {
      const point = metricSeries(d.fx, m, today, 1).at(-1);
      return point ? [{ platform, metric: m.metric, subject: m.subject ?? null, value: point.value, source: "demo" as const, capturedAt }] : [];
    });
}

export class DemoSocialSource implements SocialSource {
  readonly name = "demo";
  readonly platforms: Platform[] = ["tiktok", "instagram", "youtube", "facebook"];

  async fetchPosts(artist: ArtistRef, platform: Platform, opts?: { limit?: number }): Promise<NormalizedPost[]> {
    const d = findDemo(artist.demoKey);
    return d ? demoPosts(d, platform, opts?.limit ?? 30) : [];
  }

  async fetchMetrics(artist: ArtistRef, platform: Platform): Promise<NormalizedMetric[]> {
    const d = findDemo(artist.demoKey);
    return d ? demoMetrics(d, platform) : [];
  }
}

export class DemoTrendSource implements TrendSource {
  async fetchTrends(_opts: { region: string; genres: string[] }): Promise<TrendItem[]> {
    const capturedAt = new Date();
    return demoTrends.map((t) => ({ ...t, source: "demo" as const, capturedAt }));
  }
}

export class DemoListenersSource implements ListenersSource {
  async monthlyListeners(artist: ArtistRef): Promise<NormalizedMetric | null> {
    const d = findDemo(artist.demoKey);
    if (!d) return null;
    const capturedAt = new Date();
    if (d.kind === "shadow") return { platform: "spotify", metric: "monthly_listeners", subject: null, value: d.s.listeners, source: "demo", capturedAt };
    const series = d.fx.metrics.find((m) => m.platform === "spotify" && m.metric === "monthly_listeners");
    const point = series ? metricSeries(d.fx, series, todayIn(), 1).at(-1) : undefined;
    return point ? { platform: "spotify", metric: "monthly_listeners", subject: null, value: point.value, source: "demo", capturedAt } : null;
  }
}

/** providerPostId: `demo:<createdAtMs>:<platforms>:<plannedPostId>`. */
const encodeDemoPost = (req: PublishRequest) => `demo:${Date.now()}:${req.platforms.map((p) => p.platform).join(",")}:${req.plannedPostId}`;

export class DemoPostingProvider implements PostingProvider {
  readonly name = "demo" as const;
  private social = new DemoSocialSource();

  async ensureProfile(artist: { artistId: string; name: string; providerProfileId: string | null }): Promise<string> {
    return artist.providerProfileId?.startsWith("demo-") ? artist.providerProfileId : `demo-profile-${artist.artistId}`;
  }

  async connectUrl(_profileId: string, platform: PublishPlatform, _redirectUrl: string): Promise<string> {
    return `${config.appUrl}/onboarding/connect?connected=${platform}&demo=1`;
  }

  /** "Connected" accounts = the artist's handles on platforms we can publish to. */
  async listAccounts(profileId: string): Promise<ConnectedAccount[]> {
    const ref = profileId.replace(/^demo-profile-/, "");
    const d = findDemo(ref);
    let handles: Partial<Record<Platform, string>> = d ? handlesOf(d) : {};
    if (!d) {
      try {
        // Real (non-demo) artist in demo mode: only the platforms that went through the
        // connect link count as connected (a typed handle is not a connection).
        const [{ db }, { socialAccounts }, { and, eq }] = await Promise.all([import("../db/client"), import("../db/schema"), import("drizzle-orm")]);
        const rows = await db
          .select({ platform: socialAccounts.platform, handle: socialAccounts.handle })
          .from(socialAccounts)
          .where(and(eq(socialAccounts.artistId, ref), eq(socialAccounts.connection, "provider")));
        const owner = ref;
        return rows
          .filter((r) => (PUBLISH_PLATFORMS as readonly string[]).includes(r.platform))
          .map((r) => ({ platform: r.platform as PublishPlatform, accountId: `demo-${owner}-${r.platform}`, username: r.handle, active: true }));
      } catch {
        handles = {};
      }
    }
    const owner = d?.key ?? ref;
    return PUBLISH_PLATFORMS.filter((p) => handles[p]).map((p) => ({ platform: p, accountId: `demo-${owner}-${p}`, username: handles[p] ?? null, active: true }));
  }

  async publish(req: PublishRequest): Promise<{ providerPostId: string; states: PlatformPublishState[] }> {
    return {
      providerPostId: encodeDemoPost(req),
      states: req.platforms.map((p) => ({ platform: p.platform, status: "publishing", externalPostId: null, url: null, error: null })),
    };
  }

  async getPublishState(providerPostId: string): Promise<PlatformPublishState[]> {
    const [, ms, list, plannedPostId] = providerPostId.split(":");
    const createdAt = Number(ms);
    const platforms = (list ?? "").split(",").filter((p): p is PublishPlatform => (PUBLISH_PLATFORMS as string[]).includes(p));
    const done = Number.isFinite(createdAt) && Date.now() - createdAt >= DEMO_PUBLISH_DELAY_MS;
    return platforms.map((platform) =>
      done
        ? { platform, status: "posted", externalPostId: `demo-${plannedPostId}-${platform}`, url: `https://example.com/demo/${platform}/${plannedPostId}`, error: null }
        : { platform, status: "publishing", externalPostId: null, url: null, error: null },
    );
  }

  async postStats(artist: ArtistRef): Promise<NormalizedPost[]> {
    const out: NormalizedPost[] = [];
    for (const p of PUBLISH_PLATFORMS) out.push(...(await this.social.fetchPosts(artist, p)));
    return out;
  }

  async accountStats(artist: ArtistRef): Promise<NormalizedMetric[]> {
    const out: NormalizedMetric[] = [];
    for (const p of PUBLISH_PLATFORMS) out.push(...(await this.social.fetchMetrics(artist, p)));
    return out;
  }

  verifyWebhook(_rawBody: string, _signature: string | null): boolean {
    return true;
  }
}

/** Local render (ffmpeg, free): gradient + title. */
export class DemoCoverGenerator implements CoverGenerator {
  readonly name = "demo" as const;

  async estimate(_prompt: string): Promise<number | null> {
    return 0;
  }

  async generate(_prompt: string, opts: { title: string; seed: number }): Promise<GeneratedImage> {
    const dir = await mkdtemp(join(tmpdir(), "bckstage-cover-"));
    try {
      const out = join(dir, "cover.png");
      await renderDemoCover(out, { title: opts.title, seed: opts.seed, mood: [] });
      const bytes = new Uint8Array(await readFile(out));
      return { bytes, mime: sniffImageMime(bytes, "image/png") };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}

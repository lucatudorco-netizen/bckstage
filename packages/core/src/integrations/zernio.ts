import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { request as httpsRequest } from "node:https";
import { request as httpRequest } from "node:http";
import { basename } from "node:path";
import { timingSafeEqual, createHmac } from "node:crypto";
import type { Platform, PublishPlatform } from "../contracts";
import { addDays, todayIn } from "../lib/dates";
import {
  arr,
  date,
  IntegrationError,
  isObj,
  num,
  requestJson,
  requireEnv,
  shortHash,
  str,
  type RequestOptions,
} from "./http";
import type {
  ArtistRef,
  ConnectedAccount,
  NormalizedMetric,
  NormalizedPost,
  PlatformPublishState,
  PostingProvider,
  PublishRequest,
} from "./types";

export const ZERNIO_V1 = "https://zernio.com/api/v1";
export const ZERNIO_V2 = "https://api.zernio.com/v2";

const PLATFORM_RO: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", facebook: "Facebook", spotify: "Spotify" };
const PUBLISH_PLATFORMS: PublishPlatform[] = ["tiktok", "instagram", "youtube", "facebook"];
const PLATFORMS: Platform[] = ["tiktok", "instagram", "youtube", "spotify", "facebook"];
const asPublishPlatform = (v: unknown): PublishPlatform | null => (PUBLISH_PLATFORMS as unknown[]).includes(v) ? (v as PublishPlatform) : null;
const asPlatform = (v: unknown): Platform | null => (PLATFORMS as unknown[]).includes(v) ? (v as Platform) : null;

export function mapZernioStatus(s: unknown): PlatformPublishState["status"] {
  switch (s) {
    case "published":
      return "posted";
    case "failed":
    case "cancelled":
    case "canceled":
      return "failed";
    case "pending":
    case "processing":
    case "uploading":
    default:
      return "publishing";
  }
}

function zernioUserMessage(err: IntegrationError): string {
  switch (err.providerCode) {
    case "workspace_billing_required":
    case "PAYMENT_REQUIRED":
    case "free_tier_exceeded":
    case "card_verification_required":
      return "Pentru postare trebuie configurată plata la serviciul de postare.";
    case "account_disconnected":
    case "reconnect_required":
      return "Contul s-a deconectat. Reconectează-l și încearcă din nou.";
    case "duplicate_content":
      return "Exact postarea asta a ieșit deja în ultimele 24 de ore.";
  }
  if (err.status === 402) return "Pentru postare trebuie configurată plata la serviciul de postare.";
  if (err.status === 429) return "Ai atins limita de postări a platformei. Încearcă mai târziu.";
  return err.userMessage;
}

type ZernioLeg = {
  platform?: unknown;
  accountId?: unknown;
  status?: unknown;
  platformPostId?: unknown;
  platformPostUrl?: unknown;
  error?: unknown;
  errorMessage?: unknown;
};

function legError(leg: ZernioLeg): string | null {
  const e = leg.error ?? leg.errorMessage;
  const text = typeof e === "string" ? e : isObj(e) ? (str(e.message) ?? str(e.code)) : null;
  return text ? text.slice(0, 300) : null;
}

function legsToStates(post: unknown): PlatformPublishState[] {
  const legs = isObj(post) ? arr(post.platforms) : [];
  const out: PlatformPublishState[] = [];
  for (const raw of legs) {
    if (!isObj(raw)) continue;
    const leg = raw as ZernioLeg;
    const platform = asPublishPlatform(leg.platform);
    if (!platform) continue;
    const status = mapZernioStatus(leg.status);
    out.push({
      platform,
      status,
      externalPostId: str(leg.platformPostId),
      url: str(leg.platformPostUrl),
      error: status === "failed" ? (legError(leg) ?? "Platforma a respins postarea.") : null,
    });
  }
  return out;
}

const postId = (post: unknown): string | null => (isObj(post) ? (str(post.id) ?? str(post._id)) : null);

function putFile(uploadUrl: string, path: string, size: number, contentType: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const u = new URL(uploadUrl);
    const req = (u.protocol === "http:" ? httpRequest : httpsRequest)(
      u,
      { method: "PUT", headers: { "content-type": contentType, "content-length": String(size) } },
      (res) => {
        res.resume();
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          if (status >= 200 && status < 300) resolve();
          else
            reject(
              new IntegrationError({
                provider: "zernio",
                code: status === 403 ? "forbidden" : "provider_error",
                status,
                retryable: status >= 500,
                detail: "media PUT",
                userMessage: "N-am putut încărca video-ul. Încearcă din nou.",
              }),
            );
        });
      },
    );
    req.setTimeout(60_000, () => req.destroy(new Error("upload stalled")));
    req.on("error", () =>
      reject(new IntegrationError({ provider: "zernio", code: "network", retryable: true, detail: "media PUT", userMessage: "N-am putut încărca video-ul. Încearcă din nou." })),
    );
    const file = createReadStream(path);
    file.on("error", () => req.destroy(new Error("read failed")));
    file.pipe(req);
  });
}

function withHashtags(caption: string, hashtags: string[]): string {
  const present = new Set((caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.toLowerCase()));
  const extra = hashtags
    .map((h) => h.trim().replace(/^#*/, "#"))
    .filter((h) => h.length > 1 && !present.has(h.toLowerCase()));
  return extra.length ? `${caption.trim()}\n\n${extra.join(" ")}` : caption;
}

type TikTokFailure = "consent" | "limit" | "privacy";

const TIKTOK_FAILURE_MESSAGE: Record<TikTokFailure, string> = {
  consent: "Bifează căsuța TikTok înainte să publici.",
  limit: "TikTok spune că acest cont nu mai poate posta acum. Încearcă mai târziu.",
  privacy: "TikTok nu permite setarea asta de confidențialitate pentru cont.",
};

const failedState = (platform: PublishPlatform, reason: TikTokFailure): PlatformPublishState => ({
  platform,
  status: "failed",
  externalPostId: null,
  url: null,
  error: TIKTOK_FAILURE_MESSAGE[reason],
});

export function encodePostId(id: string | null, preFailed: { platform: PublishPlatform; reason: TikTokFailure }[]): string {
  return [id ?? "none", ...preFailed.map((f) => `${f.platform}:${f.reason}`)].join("#");
}

export function decodePostId(v: string): { id: string | null; preFailed: { platform: PublishPlatform; reason: TikTokFailure }[] } {
  const [id, ...rest] = v.split("#");
  const preFailed = rest
    .map((r) => r.split(":"))
    .map(([p, reason]) => ({ platform: asPublishPlatform(p), reason: reason as TikTokFailure }))
    .filter((f): f is { platform: PublishPlatform; reason: TikTokFailure } => !!f.platform && f.reason in TIKTOK_FAILURE_MESSAGE);
  return { id: id && id !== "none" ? id : null, preFailed };
}

export class ZernioProvider implements PostingProvider {
  readonly name = "zernio" as const;

  private async call<T>(label: string, url: string, opts: RequestOptions = {}): Promise<{ status: number; body: T }> {
    const key = requireEnv("zernio", "ZERNIO_API_KEY");
    try {
      const res = await requestJson<T>("zernio", label, url, { ...opts, headers: { authorization: `Bearer ${key}`, ...opts.headers } });
      return { status: res.status, body: res.body };
    } catch (err) {
      if (err instanceof IntegrationError) {
        throw new IntegrationError({
          provider: "zernio",
          code: err.code,
          status: err.status,
          providerCode: err.providerCode,
          retryable: err.retryable,
          userMessage: zernioUserMessage(err),
          detail: label,
        });
      }
      throw err;
    }
  }

  async ensureProfile(artist: { artistId: string; name: string; providerProfileId: string | null }): Promise<string> {
    if (artist.providerProfileId && !artist.providerProfileId.startsWith("demo-")) return artist.providerProfileId;

    const found = await this.call<{ profiles?: unknown[] }>(
      "GET /v1/profiles",
      `${ZERNIO_V1}/profiles?externalId=${encodeURIComponent(artist.artistId)}`,
    );
    const existing = arr(found.body?.profiles).map((p) => (isObj(p) ? str(p._id) : null)).find(Boolean);
    if (existing) return existing;

    const create = async (name: string) =>
      this.call<{ profile?: { _id?: string }; details?: { existingProfileId?: string } }>("POST /v1/profiles", `${ZERNIO_V1}/profiles`, {
        json: { name, externalId: artist.artistId },
        headers: { "idempotency-key": `bckstage-profile-${artist.artistId}-${shortHash(name)}` },
        idempotent: true,
        acceptStatus: [409],
      });

    let res = await create(artist.name.slice(0, 100) || "Artist");
    if (res.status === 409) {
      const existingId = str(res.body?.details?.existingProfileId);
      const codeIsName = JSON.stringify(res.body ?? {}).includes("profile_name_conflict");
      if (existingId && !codeIsName) return existingId;
      res = await create(`${artist.name.slice(0, 80)} (${artist.artistId.slice(0, 8)})`);
      if (res.status === 409) {
        const again = str(res.body?.details?.existingProfileId);
        if (again) return again;
        throw new IntegrationError({ provider: "zernio", code: "conflict", status: 409, detail: "profile create" });
      }
    }
    const id = str(res.body?.profile?._id);
    if (!id) throw new IntegrationError({ provider: "zernio", code: "bad_response", detail: "profile create: no _id" });
    return id;
  }

  async connectUrl(profileId: string, platform: PublishPlatform, redirectUrl: string): Promise<string> {
    const q = new URLSearchParams({ profileId, redirect_url: redirectUrl });
    const res = await this.call<{ authUrl?: string }>(`GET /v1/connect/${platform}`, `${ZERNIO_V1}/connect/${platform}?${q}`);
    const url = str(res.body?.authUrl);
    if (!url) throw new IntegrationError({ provider: "zernio", code: "bad_response", detail: "connect: no authUrl" });
    return url;
  }

  private async rawAccounts(profileId: string): Promise<Record<string, unknown>[]> {
    const res = await this.call<{ accounts?: unknown[] }>("GET /v1/accounts", `${ZERNIO_V1}/accounts?profileId=${encodeURIComponent(profileId)}`);
    return arr(res.body?.accounts).filter(isObj);
  }

  async listAccounts(profileId: string): Promise<ConnectedAccount[]> {
    const out: ConnectedAccount[] = [];
    for (const a of await this.rawAccounts(profileId)) {
      const platform = asPlatform(a.platform);
      const id = str(a._id);
      if (!platform || !id) continue;
      out.push({ platform, accountId: id, username: str(a.username), active: a.isActive === true });
    }
    return out;
  }

  private async tiktokOptions(accountId: string, req: PublishRequest): Promise<{ options: Record<string, unknown> } | { failed: TikTokFailure }> {
    const consent = req.tiktok;
    if (!consent || consent.contentPreviewConfirmed !== true || consent.expressConsentGiven !== true) return { failed: "consent" };
    const flags = { contentPreviewConfirmed: true, expressConsentGiven: true };
    if (consent.draft) return { options: { draft: true, ...flags } };

    const mediaType = req.mime.startsWith("image/") ? "photo" : "video";
    const res = await this.call<Record<string, unknown>>(
      "GET /v1/accounts/{id}/tiktok/creator-info",
      `${ZERNIO_V1}/accounts/${encodeURIComponent(accountId)}/tiktok/creator-info?mediaType=${mediaType}`,
    );
    const info = res.body ?? {};
    const creator = isObj(info.creator) ? info.creator : {};
    if (creator.canPostMore === false) return { failed: "limit" };
    const levels = arr(info.privacyLevels).map((l) => (isObj(l) ? str(l.value) : null)).filter((v): v is string => !!v);
    let privacyLevel: string | undefined;
    if (consent.privacyLevel) {
      if (levels.length && !levels.includes(consent.privacyLevel)) return { failed: "privacy" };
      privacyLevel = consent.privacyLevel;
    } else {
      privacyLevel = levels.includes("PUBLIC_TO_EVERYONE") ? "PUBLIC_TO_EVERYONE" : levels[0];
    }
    if (!privacyLevel) return { failed: "privacy" };
    const limits = isObj(info.postingLimits) ? info.postingLimits : {};
    const interactions = isObj(limits.interactionSettings) ? limits.interactionSettings : {};
    const commentsAllowed = isObj(interactions.allow_comment) ? interactions.allow_comment.enabled !== false : true;
    return {
      options: {
        privacyLevel,
        allowComment: commentsAllowed,
        allowDuet: false,
        allowStitch: false,
        ...flags,
      },
    };
  }

  private async findExisting(plannedPostId: string, wanted: Set<PublishPlatform>): Promise<{ id: string; states: PlatformPublishState[] } | null> {
    const res = await this.call<{ data?: unknown[] }>(
      "GET /v2/posts?externalId",
      `${ZERNIO_V2}/posts?externalId=${encodeURIComponent(plannedPostId)}&limit=20&sort=created-desc`,
    ).catch(() => null);
    for (const post of arr(res?.body?.data)) {
      const id = postId(post);
      const states = legsToStates(post);
      const covered = states.filter((s) => wanted.has(s.platform));
      if (id && covered.length === wanted.size && covered.every((s) => s.status !== "failed")) return { id, states: covered };
    }
    return null;
  }

  async publish(req: PublishRequest): Promise<{ providerPostId: string; states: PlatformPublishState[] }> {
    if (!req.platforms.length) throw new IntegrationError({ provider: "zernio", code: "bad_request", detail: "no platforms" });
    for (const p of req.platforms) {
      if (!p.accountId)
        throw new IntegrationError({ provider: "zernio", code: "bad_request", detail: `no account for ${p.platform}`, userMessage: `Conectează întâi contul de ${PLATFORM_RO[p.platform as string] ?? p.platform}.` });
    }

    const platforms: { platform: PublishPlatform; accountId: string; platformOptions?: Record<string, unknown> }[] = [];
    const preFailed: { platform: PublishPlatform; reason: TikTokFailure }[] = [];
    for (const p of req.platforms) {
      if (p.platform === "tiktok") {
        const t = await this.tiktokOptions(p.accountId!, req);
        if ("failed" in t) {
          preFailed.push({ platform: p.platform, reason: t.failed });
          continue;
        }
        platforms.push({ platform: p.platform, accountId: p.accountId!, platformOptions: t.options });
      } else {
        platforms.push({ platform: p.platform, accountId: p.accountId! });
      }
    }
    const failedStates = preFailed.map((f) => failedState(f.platform, f.reason));
    if (!platforms.length) return { providerPostId: encodePostId(null, preFailed), states: failedStates };

    const existing = await this.findExisting(req.plannedPostId, new Set(platforms.map((p) => p.platform)));
    if (existing) return { providerPostId: encodePostId(existing.id, preFailed), states: [...existing.states, ...failedStates] };

    const { size } = await stat(req.mediaPath);
    const presign = await this.call<{ uploadUrl?: string; publicUrl?: string }>("POST /v1/media/presign", `${ZERNIO_V1}/media/presign`, {
      json: { filename: basename(req.mediaPath), contentType: req.mime, size },
      idempotent: true,
    });
    const uploadUrl = str(presign.body?.uploadUrl);
    const publicUrl = str(presign.body?.publicUrl);
    if (!uploadUrl || !publicUrl) throw new IntegrationError({ provider: "zernio", code: "bad_response", detail: "presign: missing urls" });
    await putFile(uploadUrl, req.mediaPath, size, req.mime);

    const body = {
      content: withHashtags(req.caption, req.hashtags),
      mediaItems: [{ type: req.mime.startsWith("image/") ? "image" : "video", url: publicUrl }],
      platforms,
      publishNow: true,
      externalId: req.plannedPostId,
    };
    const idemKey = `${req.plannedPostId}-${shortHash(JSON.stringify(body))}`;
    const res = await this.call<Record<string, unknown>>("POST /v2/posts", `${ZERNIO_V2}/posts`, {
      json: body,
      headers: { "idempotency-key": idemKey },
      idempotent: true,
      timeoutMs: 60_000,
      acceptStatus: [409],
    });

    if (res.status === 409) {
      const details = isObj(res.body?.error) && isObj(res.body.error.details) ? res.body.error.details : isObj(res.body?.details) ? res.body.details : {};
      const existingId = str(details.existingPostId);
      if (existingId) return { providerPostId: encodePostId(existingId, preFailed), states: [...(await this.getPublishState(existingId)), ...failedStates] };
      throw new IntegrationError({ provider: "zernio", code: "conflict", status: 409, detail: "create post", userMessage: "Postarea se publică deja." });
    }

    const id = postId(res.body);
    if (!id) throw new IntegrationError({ provider: "zernio", code: "bad_response", detail: "create post: no id" });
    const states = legsToStates(res.body);
    for (const p of platforms) {
      if (!states.some((s) => s.platform === p.platform))
        states.push({ platform: p.platform, status: "publishing", externalPostId: null, url: null, error: null });
    }
    return { providerPostId: encodePostId(id, preFailed), states: [...states, ...failedStates] };
  }

  async getPublishState(providerPostId: string): Promise<PlatformPublishState[]> {
    const { id, preFailed } = decodePostId(providerPostId);
    const failed = preFailed.map((f) => failedState(f.platform, f.reason));
    if (!id) return failed;
    const res = await this.call<unknown>("GET /v2/posts/{id}", `${ZERNIO_V2}/posts/${encodeURIComponent(id)}`);
    return [...legsToStates(res.body), ...failed];
  }

  async postStats(artist: ArtistRef): Promise<NormalizedPost[]> {
    const profileId = artist.providerProfileId;
    if (!profileId || profileId.startsWith("demo-")) return [];
    const capturedAt = new Date();
    const fromDate = addDays(todayIn("UTC"), -90);
    const out: NormalizedPost[] = [];
    for (let page = 1; page <= 4; page++) {
      const q = new URLSearchParams({ profileId, fromDate, source: "all", limit: "100", page: String(page) });
      const res = await this.call<{ posts?: unknown[]; pagination?: { pages?: number } }>("GET /v1/analytics", `${ZERNIO_V1}/analytics?${q}`, {
        timeoutMs: 30_000,
      });
      for (const raw of arr(res.body?.posts)) {
        const p = normalizeAnalyticsPost(raw, capturedAt);
        if (p) out.push(p);
      }
      const pages = num(res.body?.pagination?.pages) ?? 1;
      if (page >= pages) break;
    }
    return out;
  }

  async accountStats(artist: ArtistRef): Promise<NormalizedMetric[]> {
    const profileId = artist.providerProfileId;
    if (!profileId || profileId.startsWith("demo-")) return [];
    const out: NormalizedMetric[] = [];
    for (const a of await this.rawAccounts(profileId)) {
      const platform = asPlatform(a.platform);
      const followers = num(a.followersCount);
      if (!platform || followers === null) continue;
      out.push({
        platform,
        metric: platform === "youtube" ? "subscribers" : "followers",
        subject: null,
        value: followers,
        source: "posting_provider",
        capturedAt: date(a.followersLastUpdated) ?? new Date(),
      });
    }
    return out;
  }

  verifyWebhook(rawBody: string, signature: string | null): boolean {
    return verifyZernioSignature(rawBody, signature, process.env.ZERNIO_WEBHOOK_SECRET?.trim() ?? "");
  }
}

export function verifyZernioSignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const given = signature.trim().toLowerCase();
  if (given.length !== expected.length || !/^[0-9a-f]+$/.test(given)) return false;
  return timingSafeEqual(Buffer.from(given, "hex"), Buffer.from(expected, "hex"));
}

export function normalizeAnalyticsPost(raw: unknown, capturedAt: Date): NormalizedPost | null {
  if (!isObj(raw)) return null;
  const legs = arr(raw.platformAnalytics).filter(isObj);
  const leg = legs[0] ?? {};
  const platform = asPlatform(raw.platform) ?? asPlatform(leg.platform);
  const postedAt = date(raw.publishedAt);
  const externalId = str(raw.platformPostId) ?? str(leg.platformPostId) ?? str(raw._id) ?? str(raw.postId);
  if (!platform || !postedAt || !externalId) return null;
  const a = isObj(raw.analytics) ? raw.analytics : isObj(leg.analytics) ? leg.analytics : {};
  return {
    platform,
    externalId,
    url: str(raw.platformPostUrl) ?? str(leg.platformPostUrl),
    caption: str(raw.content) ?? "",
    coverUrl: str(raw.thumbnailUrl),
    postedAt,
    views: num(a.views),
    likes: num(a.likes),
    comments: num(a.comments),
    shares: num(a.shares),
    sound: null,
    source: "posting_provider",
    capturedAt,
  };
}

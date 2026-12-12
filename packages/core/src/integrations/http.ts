/**
 * The boundary every live integration goes through: timeouts, limited retries
 * with backoff, and typed errors with a user-safe message.
 *
 * Never put URLs, headers or bodies into error messages or logs: some providers
 * (YouTube) take the key in the query string, and responses can echo tokens.
 */
import { createHash } from "node:crypto";

export type ProviderName = "zernio" | "scrapecreators" | "youtube" | "apify" | "higgsfield" | "fal" | "webpush";

export type IntegrationErrorCode =
  | "missing_key"
  | "bad_request"
  | "unauthorized"
  | "payment_required"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "timeout"
  | "provider_error"
  | "network"
  | "bad_response"
  | "rejected";

/**
 * A failed call to a third-party API. `userMessage` is safe to show the artist
 * (post.publish reads it); `message` is for logs and holds no secrets.
 */
export class IntegrationError extends Error {
  readonly provider: ProviderName;
  readonly code: IntegrationErrorCode;
  readonly status: number | null;
  /** The provider's own error code (e.g. `workspace_billing_required`), when it sent one. */
  readonly providerCode: string | null;
  readonly retryable: boolean;
  readonly userMessage: string;

  constructor(opts: {
    provider: ProviderName;
    code: IntegrationErrorCode;
    status?: number | null;
    providerCode?: string | null;
    retryable?: boolean;
    userMessage?: string;
    detail?: string;
  }) {
    const status = opts.status ?? null;
    super(
      `${opts.provider} ${opts.code}${status ? ` (HTTP ${status})` : ""}${opts.providerCode ? ` [${opts.providerCode}]` : ""}${opts.detail ? `: ${opts.detail}` : ""}`,
    );
    this.name = "IntegrationError";
    this.provider = opts.provider;
    this.code = opts.code;
    this.status = status;
    this.providerCode = opts.providerCode ?? null;
    this.retryable = opts.retryable ?? false;
    this.userMessage = opts.userMessage ?? defaultUserMessage(opts.provider, opts.code);
  }
}

const PROVIDER_LABEL: Record<ProviderName, string> = {
  zernio: "The posting service",
  scrapecreators: "The social data service",
  youtube: "YouTube",
  apify: "The Spotify data service",
  higgsfield: "The image service",
  fal: "The image service",
  webpush: "Push notifications",
};

function defaultUserMessage(provider: ProviderName, code: IntegrationErrorCode): string {
  const who = PROVIDER_LABEL[provider];
  switch (code) {
    case "missing_key":
    case "unauthorized":
      return `${who} isn't set up correctly. We've been told.`;
    case "payment_required":
      return `${who} needs billing set up before it can do this.`;
    case "forbidden":
      return `${who} didn't allow this. Try reconnecting the account.`;
    case "not_found":
      return `${who} couldn't find that.`;
    case "rate_limited":
      return `${who} is busy right now. Try again in a few minutes.`;
    case "timeout":
      return `${who} took too long to answer. Try again in a moment.`;
    case "bad_request":
    case "conflict":
    case "rejected":
      return `${who} didn't accept the request.`;
    default:
      return `${who} is having trouble right now. Try again in a moment.`;
  }
}

export function codeForStatus(status: number): IntegrationErrorCode {
  if (status === 400 || status === 422) return "bad_request";
  if (status === 401) return "unauthorized";
  if (status === 402) return "payment_required";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 408) return "timeout";
  if (status === 409) return "conflict";
  if (status === 429) return "rate_limited";
  return "provider_error";
}

/** Reads `process.env[name]` (trimmed) or throws a missing_key error. Never returns the value in errors. */
export function requireEnv(provider: ProviderName, name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new IntegrationError({ provider, code: "missing_key", detail: `${name} is not set` });
  return v;
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Short stable hash, for idempotency keys and cache keys. */
export const shortHash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  /** JSON body (serialized here). */
  json?: unknown;
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Extra attempts after the first one (default 2). */
  retries?: number;
  /**
   * Whether repeating the request is safe (GET, or a POST with an idempotency key).
   * Non-idempotent requests are only retried on 429, where the provider refused the work.
   */
  idempotent?: boolean;
  /** Retry-After values above this are not waited for; we fail with rate_limited instead. */
  maxRetryAfterMs?: number;
  /** Statuses the caller wants back as a value instead of an exception (e.g. 409 to read details). */
  acceptStatus?: number[];
};

export type JsonResponse<T> = { status: number; headers: Headers; body: T };

function retryAfterMs(h: Headers): number | null {
  const v = h.get("retry-after");
  if (!v) return null;
  const secs = Number(v);
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000);
  const at = Date.parse(v);
  return Number.isFinite(at) ? Math.max(0, at - Date.now()) : null;
}

const backoff = (attempt: number) => {
  const base = 500 * 2 ** attempt;
  return base + Math.random() * base;
};

/** Pulls the provider's machine-readable error code out of common envelopes, never the message. */
export function providerErrorCode(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const err = b.error;
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    if (typeof e.code === "string") return e.code;
    if (typeof e.type === "string") return e.type;
  }
  if (typeof b.code === "string") return b.code;
  if (typeof b.reason === "string") return b.reason;
  if (typeof b.error_type === "string") return b.error_type;
  return null;
}

/**
 * fetch + JSON with timeout, retries (429/5xx/network, idempotent only) and typed errors.
 * Pass `label` (e.g. "POST /v2/posts") for error messages instead of the URL.
 */
export async function requestJson<T = unknown>(
  provider: ProviderName,
  label: string,
  url: string,
  opts: RequestOptions = {},
): Promise<JsonResponse<T>> {
  const method = opts.method ?? (opts.json === undefined ? "GET" : "POST");
  const idempotent = opts.idempotent ?? method === "GET";
  const retries = opts.retries ?? 2;
  const timeoutMs = opts.timeoutMs ?? 20_000;
  const maxRetryAfter = opts.maxRetryAfterMs ?? 30_000;
  const headers: Record<string, string> = { accept: "application/json", ...opts.headers };
  if (opts.json !== undefined) headers["content-type"] = "application/json";

  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: opts.json === undefined ? undefined : JSON.stringify(opts.json),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const isTimeout = (err as Error)?.name === "TimeoutError" || (err as Error)?.name === "AbortError";
      if (idempotent && attempt < retries) {
        await sleep(backoff(attempt));
        continue;
      }
      throw new IntegrationError({ provider, code: isTimeout ? "timeout" : "network", retryable: true, detail: label });
    }

    const text = await res.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
    }

    if (res.ok || opts.acceptStatus?.includes(res.status)) {
      if (res.ok && text && body === null) {
        throw new IntegrationError({ provider, code: "bad_response", status: res.status, detail: `${label}: not JSON` });
      }
      return { status: res.status, headers: res.headers, body: body as T };
    }

    const retryable = res.status === 429 || res.status >= 500;
    const canRetry = attempt < retries && (res.status === 429 || (idempotent && res.status >= 500));
    if (canRetry) {
      const wait = retryAfterMs(res.headers) ?? backoff(attempt);
      if (wait <= maxRetryAfter) {
        await sleep(wait);
        continue;
      }
    }
    throw new IntegrationError({
      provider,
      code: codeForStatus(res.status),
      status: res.status,
      providerCode: providerErrorCode(body),
      retryable,
      detail: label,
    });
  }
}

/** Downloads a file (generated image) into memory. Images are small; videos never go through here. */
export async function downloadBytes(
  provider: ProviderName,
  url: string,
  opts: { timeoutMs?: number; maxBytes?: number; retries?: number } = {},
): Promise<{ bytes: Uint8Array; mime: string | null }> {
  const retries = opts.retries ?? 2;
  const maxBytes = opts.maxBytes ?? 30 * 1024 * 1024;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000) });
      if (!res.ok) {
        if (attempt < retries && (res.status === 429 || res.status >= 500)) {
          await sleep(backoff(attempt));
          continue;
        }
        throw new IntegrationError({ provider, code: codeForStatus(res.status), status: res.status, detail: "download" });
      }
      const len = Number(res.headers.get("content-length") ?? 0);
      if (len > maxBytes) throw new IntegrationError({ provider, code: "bad_response", detail: "download too large" });
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength > maxBytes) throw new IntegrationError({ provider, code: "bad_response", detail: "download too large" });
      return { bytes, mime: res.headers.get("content-type")?.split(";")[0]?.trim() ?? null };
    } catch (err) {
      if (err instanceof IntegrationError) throw err;
      if (attempt < retries) {
        await sleep(backoff(attempt));
        continue;
      }
      throw new IntegrationError({ provider, code: "network", retryable: true, detail: "download" });
    }
  }
}

/** Image MIME from magic bytes (falls back to the header value, then JPEG). */
export function sniffImageMime(bytes: Uint8Array, fallback: string | null): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45) return "image/webp";
  return fallback && fallback.startsWith("image/") ? fallback : "image/jpeg";
}

// ---------- small normalization helpers (unknown → null, never invented) ----------

export const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
/** Seconds from a number that may be seconds or milliseconds (values over 1000 are taken as ms). */
export const seconds = (v: unknown, unit: "s" | "ms" | "auto" = "s"): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  if (!Number.isFinite(n) || n <= 0) return null;
  const s = unit === "ms" || (unit === "auto" && n > 1000) ? n / 1000 : n;
  return Math.round(s);
};

/** ISO 8601 duration ("PT3M12S", YouTube contentDetails.duration) → seconds. */
export const isoDurationSeconds = (v: unknown): number | null => {
  if (typeof v !== "string") return null;
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(v);
  if (!m) return null;
  const total = Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0);
  return total > 0 ? Math.round(total) : null;
};

export const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);
/** Numbers or numeric strings (YouTube sends counts as strings). */
export const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
};
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const date = (v: unknown): Date | null => {
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v < 1e12 ? v * 1000 : v);
  if (typeof v === "string" && v) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
};

/** A tiny promise cache so parallel calls (posts + metrics) share one paid request. */
export class TtlCache<T> {
  private map = new Map<string, { at: number; value: Promise<T> }>();
  constructor(private ttlMs: number) {}
  get(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.map.get(key);
    if (hit && Date.now() - hit.at < this.ttlMs) return hit.value;
    const value = load();
    this.map.set(key, { at: Date.now(), value });
    value.catch(() => this.map.delete(key));
    if (this.map.size > 500) this.map.delete(this.map.keys().next().value!);
    return value;
  }
}

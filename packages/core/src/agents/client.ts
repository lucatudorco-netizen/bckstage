/**
 * The only place in the codebase that calls Claude (CLAUDE.md, plan/03).
 *
 * - Model claude-opus-5-5 through `client.beta.messages.parse` + `betaZodOutputFormat`.
 *   The beta surface is used because `betas` / `fallbacks` (server-side
 *   fallback on refusal) only exist there in @anthropic-ai/sdk 1.20.
 * - `effort` is always explicit. No `thinking` param (adaptive by default on
 *   this model), no assistant prefill, no `tool_choice`.
 * - Stable context first with `cache_control`, volatile input last.
 * - `stop_reason === "refusal"` is checked before the content is read, and a
 *   null `parsed_output` becomes a typed AgentError with a user-safe message.
 * - Every call (success or failure) is logged to `agent_runs` with tokens,
 *   cost and duration.
 * - The API key is read only by the SDK's default env lookup (ANTHROPIC_API_KEY).
 *
 * Nothing here runs unless isLive("anthropic") (see agents/index.ts).
 */
import { readFile, stat } from "node:fs/promises";
import { extname } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type {
  BetaContentBlockParam,
  BetaMessage,
  BetaTextBlockParam,
  BetaUsage,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { z } from "zod";
import type { AgentCtx } from "./types";

export const MODEL = "claude-opus-5-5";
export const BETAS = ["server-side-fallback-2026-07-01"];

export type Effort = "low" | "medium" | "high";

/**
 * Fast mode (`speed: "fast"`): up to 2.5x faster output at 2x price. On by
 * default; `CLAUDE_FAST=0` turns it off. If fast mode is rate-limited or not
 * available, the same request is retried once at standard speed.
 */
export function fastModeEnabled(): boolean {
  const v = (process.env.CLAUDE_FAST ?? "").trim().toLowerCase();
  return !(v === "0" || v === "false" || v === "off" || v === "no");
}

/**
 * The fast attempt runs with maxRetries 0, so anything retryable (429 fast-mode
 * rate limit, 5xx/529, connection errors) or a 4xx about speed/fast falls back
 * to one standard-speed request (which keeps the SDK's normal retries).
 */
function isFastUnavailable(err: unknown): boolean {
  if (err instanceof Anthropic.APIConnectionError) return true;
  if (!(err instanceof Anthropic.APIError)) return false;
  const status = err.status ?? 0;
  if (status === 429 || status >= 500) return true;
  const msg = (err.message ?? "").toLowerCase();
  return (err.status === 400 || err.status === 403 || err.status === 404) && (msg.includes("speed") || msg.includes("fast"));
}

/**
 * USD per million tokens. Cache writes (5-minute TTL) cost 1.25× input,
 * 1-hour writes 2×, cache reads 0.1× input.
 */
// verify pricing: no official price list in the SDK or repo; these are the agreed defaults.
export const PRICING: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 5, output: 25 },
};
const CACHE_WRITE_5M = 1.25;
const CACHE_WRITE_1H = 2;
const CACHE_READ = 0.1;

export type AgentErrorCode = "refusal" | "no_output" | "truncated" | "api_error" | "invalid_input";

/** Thrown by every live agent. `message` is safe to show to the artist. */
export class AgentError extends Error {
  readonly code: AgentErrorCode;
  readonly agent: string;
  /** Internal detail for logs (never shown to the artist, never contains secrets). */
  readonly detail: string | null;

  constructor(code: AgentErrorCode, agent: string, message: string, detail: string | null = null) {
    super(message);
    this.name = "AgentError";
    this.code = code;
    this.agent = agent;
    this.detail = detail;
  }
}

const USER_MESSAGE: Record<AgentErrorCode, string> = {
  refusal: "Managerul tău n-a putut lucra la asta. Schimbă puțin cererea.",
  no_output: "Managerul tău s-a pierdut pe drum. Încearcă din nou peste un minut.",
  truncated: "E prea mult pentru o singură dată. Încearcă mai puține postări sau o perioadă mai scurtă.",
  api_error: "Managerul tău e indisponibil acum. Încearcă din nou peste un minut.",
  invalid_input: "Ceva din cerere nu e în regulă. Verifică și încearcă din nou.",
};

// ---------- Cost ----------

export type RunUsage = { inputTokens: number; outputTokens: number; cacheWriteTokens: number; cacheReadTokens: number; costUsd: number };

export function costOf(usage: BetaUsage | null | undefined, model: string = MODEL): RunUsage {
  const price = PRICING[model] ?? PRICING[MODEL]!;
  const input = usage?.input_tokens ?? 0;
  const output = usage?.output_tokens ?? 0;
  const write1h = usage?.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  const writeTotal = usage?.cache_creation_input_tokens ?? 0;
  const write5m = Math.max(0, writeTotal - write1h);
  const read = usage?.cache_read_input_tokens ?? 0;
  // Fast mode costs 2x on every token class.
  const speedFactor = usage?.speed === "fast" ? 2 : 1;
  const costUsd =
    speedFactor *
    (input * price.input +
      write5m * price.input * CACHE_WRITE_5M +
      write1h * price.input * CACHE_WRITE_1H +
      read * price.input * CACHE_READ +
      output * price.output) /
    1_000_000;
  return { inputTokens: input + writeTotal + read, outputTokens: output, cacheWriteTokens: writeTotal, cacheReadTokens: read, costUsd };
}

/** Running total for this process (the eval prints it). */
export const costMeter = { calls: 0, failures: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };

// ---------- Request building ----------

const IMAGE_TYPES: Record<string, "image/jpeg" | "image/png" | "image/gif" | "image/webp"> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};
/** The API's base64 image limit is 5 MB; stay under it. */
const MAX_IMAGE_BYTES = 4_800_000;
const MAX_IMAGES = 10;

/** Reads local images as base64 blocks. Skips missing, unsupported or oversized files. */
export async function imageBlocks(paths: string[]): Promise<{ blocks: BetaContentBlockParam[]; skipped: string[] }> {
  const blocks: BetaContentBlockParam[] = [];
  const skipped: string[] = [];
  for (const path of paths.slice(0, MAX_IMAGES)) {
    const mediaType = IMAGE_TYPES[extname(path).toLowerCase()];
    try {
      if (!mediaType) throw new Error("unsupported type");
      const info = await stat(path);
      if (info.size > MAX_IMAGE_BYTES) throw new Error("too large");
      const data = (await readFile(path)).toString("base64");
      blocks.push({ type: "image", source: { type: "base64", media_type: mediaType, data } });
    } catch {
      skipped.push(path);
    }
  }
  return { blocks, skipped: [...skipped, ...paths.slice(MAX_IMAGES)] };
}

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  // No apiKey argument: the SDK reads ANTHROPIC_API_KEY from the environment itself.
  client ??= new Anthropic({ maxRetries: 2 });
  return client;
}

// ---------- Logging ----------

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}… [+${s.length - n} chars]` : s);

async function logRun(row: {
  agent: string;
  ctx: AgentCtx;
  input: unknown;
  output: unknown;
  usage: RunUsage;
  durationMs: number;
}) {
  try {
    // Imported lazily so demo mode and scripts never open a DB pool through this file.
    const [{ db }, { agentRuns }] = await Promise.all([import("../db/client"), import("../db/schema")]);
    await db.insert(agentRuns).values({
      agent: row.agent,
      artistId: row.ctx.artistId,
      timelineId: row.ctx.timelineId ?? null,
      input: row.input,
      output: row.output,
      inputTokens: row.usage.inputTokens,
      outputTokens: row.usage.outputTokens,
      costUsd: row.usage.costUsd,
      durationMs: row.durationMs,
    });
  } catch (err) {
    // Logging must never break the agent. Only the error class/message, never request data.
    console.warn(`[agents] could not log agent_runs for ${row.agent}: ${err instanceof Error ? err.message : "unknown error"}`);
  }
}

// ---------- runAgent ----------

export type RunAgentOptions<S extends z.ZodType> = {
  /** Name logged in agent_runs, e.g. "planner.plan". */
  agent: string;
  ctx: AgentCtx;
  /** Output schema from contracts/agents.ts. */
  schema: S;
  /** Role and rules of this agent (stable across calls). */
  system: string;
  /** Stable context (persona, posts, stats), in order. The last block gets cache_control. */
  stable: string[];
  /** What changes per call (the task, answers, today's date). Goes last. */
  volatile: string;
  /** Local image files (covers, keyframes), sent as base64 image blocks. */
  images?: string[];
  effort: Effort;
  maxTokens?: number;
  /** Short summary stored in agent_runs.input (defaults to clipped prompt text). */
  inputSummary?: Record<string, unknown>;
};

/**
 * One structured call to Claude. Returns the parsed, schema-valid output or
 * throws an AgentError. Always logs to agent_runs.
 */
export async function runAgent<S extends z.ZodType>(opts: RunAgentOptions<S>): Promise<z.infer<S>> {
  const started = Date.now();
  const { blocks: images, skipped } = await imageBlocks(opts.images ?? []);

  const stableBlocks: BetaTextBlockParam[] = opts.stable.map((text) => ({ type: "text", text }));
  const lastStable = stableBlocks[stableBlocks.length - 1];
  if (lastStable) lastStable.cache_control = { type: "ephemeral" };

  const content: BetaContentBlockParam[] = [...stableBlocks, ...images, { type: "text", text: opts.volatile }];

  // Wrap the SDK's zod format so a bad payload yields parsed_output = null
  // (we then throw our own AgentError) instead of an exception that loses usage.
  const base = betaZodOutputFormat(opts.schema);
  let parseProblem: string | null = null;
  const format = {
    type: base.type,
    schema: base.schema,
    parse: (text: string): z.infer<S> | null => {
      try {
        return base.parse(text);
      } catch (err) {
        parseProblem = err instanceof Error ? err.message.slice(0, 500) : "parse failed";
        return null;
      }
    },
  };

  const inputSummary = {
    model: MODEL,
    effort: opts.effort,
    ...(opts.inputSummary ?? {}),
    volatile: clip(opts.volatile, 4000),
    stableChars: opts.stable.reduce((n, s) => n + s.length, 0),
    images: images.length,
    ...(skipped.length ? { skippedImages: skipped.length } : {}),
  };

  let message: BetaMessage | null = null;
  const request = (fast: boolean) =>
    anthropic().beta.messages.parse({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 8000,
      betas: BETAS,
      fallbacks: "default",
      ...(fast ? { speed: "fast" as const } : {}),
      system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
      output_config: { format, effort: opts.effort },
    }, fast ? { maxRetries: 0 } : undefined);
  let requestedSpeed: "fast" | "standard" = fastModeEnabled() ? "fast" : "standard";
  try {
    let parsed;
    try {
      parsed = await request(requestedSpeed === "fast");
    } catch (err) {
      if (requestedSpeed !== "fast" || !isFastUnavailable(err)) throw err;
      console.warn(`[agents] ${opts.agent}: fast mode unavailable (${err instanceof Anthropic.APIError ? err.status : "?"}), retrying at standard speed`);
      requestedSpeed = "standard";
      parsed = await request(false);
    }
    message = parsed;
    const speed = parsed.usage?.speed ?? requestedSpeed;
    (inputSummary as Record<string, unknown>).speed = speed;
    const usage = costOf(parsed.usage, parsed.model);
    const durationMs = Date.now() - started;
    costMeter.calls++;
    costMeter.inputTokens += usage.inputTokens;
    costMeter.outputTokens += usage.outputTokens;
    costMeter.costUsd += usage.costUsd;

    // Refusal first: the content of a refused message isn't usable.
    if (parsed.stop_reason === "refusal") {
      costMeter.failures++;
      const category = parsed.stop_details?.category ?? null;
      await logRun({ agent: opts.agent, ctx: opts.ctx, input: inputSummary, output: { error: "refusal", category }, usage, durationMs });
      throw new AgentError("refusal", opts.agent, USER_MESSAGE.refusal, `refusal (${category ?? "no category"})`);
    }
    const output = parsed.parsed_output as z.infer<S> | null;
    if (output == null) {
      costMeter.failures++;
      const code: AgentErrorCode = parsed.stop_reason === "max_tokens" ? "truncated" : "no_output";
      await logRun({
        agent: opts.agent,
        ctx: opts.ctx,
        input: inputSummary,
        output: { error: code, stopReason: parsed.stop_reason, parseProblem },
        usage,
        durationMs,
      });
      throw new AgentError(code, opts.agent, USER_MESSAGE[code], parseProblem ?? `stop_reason=${parsed.stop_reason}`);
    }
    await logRun({ agent: opts.agent, ctx: opts.ctx, input: { ...inputSummary, servedBy: parsed.model }, output, usage, durationMs });
    return output;
  } catch (err) {
    if (err instanceof AgentError) throw err;
    costMeter.failures++;
    const durationMs = Date.now() - started;
    const usage = costOf(message?.usage);
    const status = err instanceof Anthropic.APIError ? err.status : undefined;
    const detail = err instanceof Error ? `${err.name}${status ? ` ${status}` : ""}: ${err.message.slice(0, 300)}` : "unknown error";
    await logRun({ agent: opts.agent, ctx: opts.ctx, input: inputSummary, output: { error: "api_error", detail }, usage, durationMs });
    const code: AgentErrorCode = status === 400 ? "invalid_input" : "api_error";
    throw new AgentError(code, opts.agent, USER_MESSAGE[code], detail);
  }
}

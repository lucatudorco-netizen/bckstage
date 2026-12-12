/**
 * Higgsfield: album covers (async generate + poll), first choice.
 *
 * Docs (read 2026-12-12):
 *   - Overview + auth:   https://docs.higgsfield.ai (`Authorization: Key <KEY_ID>:<SECRET>`, base https://api.higgsfield.ai)
 *   - Soul V2 schema:    https://docs.higgsfield.ai/docs/models/soul-2/generate.md
 *                        (POST /higgsfield-ai/soul/v2/standard: prompt, aspect_ratio 1:1, resolution 720p|1080p,
 *                        seed 1..1000000, batch_size 1|4)
 *   - Requests/polling:  https://docs.higgsfield.ai/docs/concepts/requests.md
 *                        (GET /requests/{id}/status → queued | in_progress | completed | failed | nsfw | canceled;
 *                        completed → images[].url)
 *   - Estimate/billing:  https://docs.higgsfield.ai/docs/concepts/billing-and-retention.md
 *                        (POST /estimate/{model-path} with the same body → { usd: "0.094" }; files deleted after 7 days)
 *   - Errors:            https://docs.higgsfield.ai/docs/concepts/errors.md (403 = insufficient balance, 429 queue full)
 *
 * Env: HIGGSFIELD_API_KEY = "KEY_ID:SECRET" on one line.
 * Cost: from ~$0.003 per Soul 2 image (the estimate endpoint is authoritative);
 * failed/nsfw requests aren't charged. Minimum top-up: unverified.
 */
import { downloadBytes, IntegrationError, isObj, requestJson, requireEnv, shortHash, sleep, sniffImageMime, str, arr } from "./http";
import type { CoverGenerator, GeneratedImage } from "./types";

export const HIGGSFIELD_BASE = "https://api.higgsfield.ai";
export const HIGGSFIELD_MODEL = "higgsfield-ai/soul/v2/standard";
const POLL_MS = 2_000;
const MAX_WAIT_MS = 180_000;

const auth = () => ({ authorization: `Key ${requireEnv("higgsfield", "HIGGSFIELD_API_KEY")}` });

function body(prompt: string, seed?: number) {
  return {
    prompt,
    aspect_ratio: "1:1",
    resolution: "1080p",
    batch_size: 1,
    ...(seed !== undefined ? { seed: Math.min(Math.max(Math.round(seed), 1), 1_000_000) } : {}),
  };
}

export class HiggsfieldGenerator implements CoverGenerator {
  readonly name = "higgsfield" as const;

  async estimate(prompt: string): Promise<number | null> {
    const res = await requestJson<{ usd?: unknown }>("higgsfield", "POST /estimate", `${HIGGSFIELD_BASE}/estimate/${HIGGSFIELD_MODEL}`, {
      json: body(prompt, 1),
      headers: auth(),
      idempotent: true, // an estimate has no side effects
      timeoutMs: 15_000,
    });
    const usd = Number(res.body?.usd);
    return Number.isFinite(usd) ? usd : null;
  }

  async generate(prompt: string, opts: { title: string; seed: number }): Promise<GeneratedImage> {
    const payload = body(prompt, opts.seed);
    const submit = await requestJson<Record<string, unknown>>("higgsfield", "POST generate", `${HIGGSFIELD_BASE}/${HIGGSFIELD_MODEL}`, {
      json: payload,
      // Same key on a retried submit → no second charge.
      headers: { ...auth(), "idempotency-key": `bckstage-cover-${shortHash(JSON.stringify(payload))}` },
      idempotent: true,
      timeoutMs: 30_000,
    });
    const requestId = str(submit.body?.request_id);
    if (!requestId) throw new IntegrationError({ provider: "higgsfield", code: "bad_response", detail: "no request_id" });
    const statusUrl = `${HIGGSFIELD_BASE}/requests/${encodeURIComponent(requestId)}/status`;

    const started = Date.now();
    while (Date.now() - started < MAX_WAIT_MS) {
      await sleep(POLL_MS);
      const res = await requestJson<Record<string, unknown>>("higgsfield", "GET status", statusUrl, { headers: auth(), timeoutMs: 15_000 });
      const status = str(res.body?.status);
      if (status === "completed") {
        const url = arr(res.body?.images).map((i) => (isObj(i) ? str(i.url) : null)).find(Boolean);
        if (!url) throw new IntegrationError({ provider: "higgsfield", code: "bad_response", detail: "completed without images" });
        // Download right away: Higgsfield deletes outputs after 7 days.
        const file = await downloadBytes("higgsfield", url);
        return { bytes: file.bytes, mime: sniffImageMime(file.bytes, file.mime) };
      }
      if (status === "failed" || status === "nsfw" || status === "canceled") {
        throw new IntegrationError({
          provider: "higgsfield",
          code: "rejected",
          detail: `request ${status}`,
          userMessage: status === "nsfw" ? "Serviciul de imagini a refuzat ideea de copertă. Încearcă alte cuvinte." : "Serviciul de imagini n-a putut face coperta.",
        });
      }
    }
    throw new IntegrationError({ provider: "higgsfield", code: "timeout", detail: "generation took too long" });
  }
}

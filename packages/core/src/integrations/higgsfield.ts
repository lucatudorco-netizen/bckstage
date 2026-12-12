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

import { arr, downloadBytes, IntegrationError, isObj, requestJson, requireEnv, sleep, sniffImageMime, str } from "./http";
import type { CoverGenerator, GeneratedImage } from "./types";

export const FAL_QUEUE = "https://queue.fal.run";
export const FAL_MODEL = "fal-ai/flux/schnell";
const FAL_APP = "fal-ai/flux";
const LIST_PRICE_USD = 0.003;
const POLL_MS = 1_500;
const MAX_WAIT_MS = 120_000;

const auth = () => ({ authorization: `Key ${requireEnv("fal", "FAL_KEY")}` });

export class FalGenerator implements CoverGenerator {
  readonly name = "fal" as const;

  async estimate(_prompt: string): Promise<number | null> {
    return LIST_PRICE_USD;
  }

  async generate(prompt: string, opts: { title: string; seed: number }): Promise<GeneratedImage> {
    const submit = await requestJson<Record<string, unknown>>("fal", "POST queue submit", `${FAL_QUEUE}/${FAL_MODEL}`, {
      json: { prompt, image_size: "square_hd", seed: opts.seed, num_images: 1, output_format: "jpeg", enable_safety_checker: true },
      headers: auth(),
      idempotent: false,
      timeoutMs: 30_000,
    });
    const requestId = str(submit.body?.request_id);
    if (!requestId) throw new IntegrationError({ provider: "fal", code: "bad_response", detail: "no request_id" });
    const statusUrl = str(submit.body?.status_url) ?? `${FAL_QUEUE}/${FAL_APP}/requests/${requestId}/status`;
    const responseUrl = str(submit.body?.response_url) ?? `${FAL_QUEUE}/${FAL_APP}/requests/${requestId}`;

    const started = Date.now();
    for (;;) {
      if (Date.now() - started > MAX_WAIT_MS) throw new IntegrationError({ provider: "fal", code: "timeout", detail: "generation took too long" });
      await sleep(POLL_MS);
      const s = await requestJson<Record<string, unknown>>("fal", "GET status", statusUrl, { headers: auth(), timeoutMs: 15_000 });
      if (str(s.body?.status) !== "COMPLETED") continue;
      if (s.body?.error) throw new IntegrationError({ provider: "fal", code: "rejected", providerCode: str(s.body.error_type), detail: "request failed" });
      break;
    }

    const result = await requestJson<Record<string, unknown>>("fal", "GET result", responseUrl, { headers: auth(), timeoutMs: 20_000 });
    if (arr(result.body?.has_nsfw_concepts)[0] === true) {
      throw new IntegrationError({ provider: "fal", code: "rejected", detail: "nsfw", userMessage: "Serviciul de imagini a refuzat ideea de copertă. Încearcă alte cuvinte." });
    }
    const url = arr(result.body?.images).map((i) => (isObj(i) ? str(i.url) : null)).find(Boolean);
    if (!url) throw new IntegrationError({ provider: "fal", code: "bad_response", detail: "no image url" });
    const file = await downloadBytes("fal", url);
    return { bytes: file.bytes, mime: sniffImageMime(file.bytes, file.mime) };
  }
}

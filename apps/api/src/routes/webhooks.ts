import { Hono } from "hono";
import { handleZernioWebhook } from "@bckstage/core/services";
import type { AppEnv } from "../env";

/** Provider callbacks. The raw body is needed for the HMAC check. */
export const webhooks = new Hono<AppEnv>().post("/webhooks/zernio", async (c) => {
  const raw = await c.req.text();
  const result = await handleZernioWebhook(raw, c.req.header("x-zernio-signature") ?? null);
  return c.json(result);
});

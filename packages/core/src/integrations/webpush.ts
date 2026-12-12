/// <reference path="./web-push.d.ts" />
/**
 * Web Push (VAPID) with `web-push` 4. Free, so it's on whenever the three VAPID
 * env vars are set (not gated by LIVE_INTEGRATIONS).
 *
 * Docs: https://github.com/web-push-libs/web-push#readme (setVapidDetails, sendNotification;
 * a 404/410 from the push service means the subscription is gone).
 * Payload limit is 4 KB: we send only {id, title, body, url}.
 */
import { sendNotification, setVapidDetails } from "web-push";
import type { PushPayload, PushSender, PushTarget } from "./types";

const env = (n: string) => process.env[n]?.trim() ?? "";

export function vapidConfigured(): boolean {
  return !!(env("VAPID_SUBJECT") && env("VAPID_PUBLIC_KEY") && env("VAPID_PRIVATE_KEY"));
}

export class WebPushSender implements PushSender {
  readonly enabled: boolean;

  constructor() {
    let ok = vapidConfigured();
    if (ok) {
      try {
        setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
      } catch {
        // Malformed keys: stay disabled rather than crash (the message could include key material, so it isn't logged).
        console.warn("[webpush] VAPID details are invalid; push disabled");
        ok = false;
      }
    }
    this.enabled = ok;
  }

  async send(target: PushTarget, payload: PushPayload): Promise<"sent" | "gone" | "failed"> {
    if (!this.enabled) return "failed";
    try {
      const body = JSON.stringify({ id: payload.id, title: payload.title, body: payload.body, url: payload.url });
      await sendNotification({ endpoint: target.endpoint, keys: target.keys }, body, { TTL: 6 * 3600, urgency: "normal", timeout: 10_000 });
      return "sent";
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return "gone";
      console.warn(`[webpush] send failed${status ? ` (HTTP ${status})` : ""}`);
      return "failed";
    }
  }
}

/** Used when VAPID isn't configured: never throws, never sends. */
export class DisabledPushSender implements PushSender {
  readonly enabled = false;
  async send(): Promise<"failed"> {
    return "failed";
  }
}

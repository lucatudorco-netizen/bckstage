/**
 * Minimal types for web-push 4 (ESM, named exports, ships no types).
 * Source: node_modules/web-push/src/index.js and web-push-error.js.
 */
declare module "web-push" {
  export type PushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };
  export type SendResult = { statusCode: number; body: string; headers: Record<string, string> };
  export type RequestOptions = {
    TTL?: number;
    urgency?: "very-low" | "low" | "normal" | "high";
    topic?: string;
    timeout?: number;
    headers?: Record<string, string>;
    vapidDetails?: { subject: string; publicKey: string; privateKey: string };
  };
  export class WebPushError extends Error {
    statusCode: number;
    headers: Record<string, string>;
    body: string;
    endpoint: string;
  }
  export function setVapidDetails(subject: string, publicKey: string, privateKey: string): void;
  export function sendNotification(subscription: PushSubscription, payload?: string | Buffer | null, options?: RequestOptions): Promise<SendResult>;
  export function generateVAPIDKeys(): { publicKey: string; privateKey: string };
}

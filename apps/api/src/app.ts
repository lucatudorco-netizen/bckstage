import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { auth } from "@bckstage/core/auth";
import { ServiceError } from "@bckstage/core/services";
import type { AppEnv } from "./env";
import { session } from "./lib/session";
import { artist } from "./routes/artist";
import { core } from "./routes/core";
import { invites, label } from "./routes/label";
import { webhooks } from "./routes/webhooks";
import { media } from "./routes/media";
import { notifications } from "./routes/notifications";

/**
 * Every /api/* endpoint (plan/08-api-brief-dennis.md). Routes only validate
 * and call @bckstage/core/services. Errors: `{ error: { code, message } }`.
 */
export const app = new Hono<AppEnv>().basePath("/api");

app.get("/health", (c) => c.json({ ok: true }));

// Better Auth (signup/login/session); real flows arrive in B1.
app.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw));

app.use("*", session);
app.route("/", core);
app.route("/", artist);
app.route("/", media);
app.route("/", notifications);
app.route("/", label);
app.route("/", invites);
app.route("/", webhooks);

app.notFound((c) => c.json({ error: { code: "not_found", message: "This endpoint doesn't exist." } }, 404));

app.onError((err, c) => {
  if (err instanceof ServiceError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  if (err instanceof HTTPException) {
    return c.json({ error: { code: "http_error", message: err.message } }, err.status);
  }
  console.error("[api] unhandled error", err);
  return c.json({ error: { code: "internal", message: "Something went wrong on our side. Try again in a moment." } }, 500);
});

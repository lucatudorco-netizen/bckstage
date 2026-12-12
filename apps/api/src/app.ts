import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/**
 * Error shape for every endpoint (plan/08-api-brief-dennis.md):
 * `{ error: { code, message } }`, where `message` can be shown to the user.
 */
export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const app = new Hono().basePath("/api");

app.get("/health", (c) => c.json({ ok: true }));

app.notFound((c) =>
  c.json({ error: { code: "not_found", message: "This endpoint doesn't exist." } }, 404),
);

app.onError((err, c) => {
  if (err instanceof ApiError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  if (err instanceof HTTPException) {
    return c.json({ error: { code: "http_error", message: err.message } }, err.status);
  }
  console.error("[api] unhandled error", err);
  return c.json(
    { error: { code: "internal", message: "Something went wrong on our side. Try again in a moment." } },
    500,
  );
});

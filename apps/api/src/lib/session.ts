import { createMiddleware } from "hono/factory";
import { auth } from "@bckstage/core/auth";
import { resolveViewer } from "@bckstage/core/services";
import type { AppEnv } from "../env";

/** Puts the signed-in viewer (or null) on every request. Routes decide what they require. */
export const session = createMiddleware<AppEnv>(async (c, next) => {
  const s = await auth.api.getSession({ headers: c.req.raw.headers });
  c.set("viewer", s ? await resolveViewer(s.user.id) : null);
  await next();
});

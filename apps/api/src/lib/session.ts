import { createMiddleware } from "hono/factory";
import { auth } from "@bckstage/core/auth";
import { resolveViewer } from "@bckstage/core/services";
import type { AppEnv } from "../env";

export const session = createMiddleware<AppEnv>(async (c, next) => {
  const s = await auth.api.getSession({ headers: c.req.raw.headers });
  c.set("viewer", s ? await resolveViewer(s.user.id) : null);
  await next();
});

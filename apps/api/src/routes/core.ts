import { Hono } from "hono";
import { auth } from "@bckstage/core/auth";
import { DemoPersona, DemoResponse, Job, Me } from "@bckstage/core/contracts";
import { demoTarget, getJob, getMe, ServiceError } from "@bckstage/core/services";
import { z } from "zod";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

/** Demo login, /me and job polling. */
export const core = new Hono<AppEnv>()
  .post("/demo/:persona", validate("param", z.object({ persona: DemoPersona })), async (c) => {
    const { userId, redirectTo } = demoTarget(c.req.valid("param").persona);
    const { headers } = await auth.api.demoSignIn({ body: { userId }, returnHeaders: true });
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, DemoResponse, { redirectTo });
  })
  .get("/me", async (c) => reply(c, Me, await getMe(c.get("viewer"))))
  .get("/jobs/:id", async (c) => {
    const viewer = c.get("viewer");
    if (!viewer) throw new ServiceError(401, "unauthorized", "Please sign in first.");
    return reply(c, Job, await getJob(viewer, c.req.param("id")));
  });

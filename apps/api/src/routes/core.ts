import { Hono } from "hono";
import { auth } from "@bckstage/core/auth";
import { DemoResponse, Job, LoginRequest, LoginResponse, Me } from "@bckstage/core/contracts";
import { emailLogin, getJob, getMe, juryTarget, ServiceError } from "@bckstage/core/services";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

export const core = new Hono<AppEnv>()
  .post("/login", validate("json", LoginRequest), async (c) => {
    const { headers, response } = await emailLogin(c.req.valid("json"));
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, LoginResponse, response);
  })
  .post("/jury", async (c) => {
    const { userId, redirectTo } = await juryTarget();
    const { headers } = await auth.api.demoSignIn({ body: { userId }, returnHeaders: true });
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, DemoResponse, { redirectTo });
  })
  .get("/me", async (c) => reply(c, Me, await getMe(c.get("viewer"))))
  .get("/jobs/:id", async (c) => {
    const viewer = c.get("viewer");
    if (!viewer) throw new ServiceError(401, "unauthorized", "Intră în cont mai întâi.");
    return reply(c, Job, await getJob(viewer, c.req.param("id")));
  });

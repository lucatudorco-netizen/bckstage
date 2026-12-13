import { Hono } from "hono";
import { auth } from "@bckstage/core/auth";
import { DemoPersona, DemoResponse, DevScenario, DevScenarioResponse, Job, LoginRequest, LoginResponse, Me } from "@bckstage/core/contracts";
import { demoTarget, emailLogin, getJob, getMe, juryTarget, runDevScenario, ServiceError } from "@bckstage/core/services";
import { z } from "zod";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

export const core = new Hono<AppEnv>()
  .post("/login", validate("json", LoginRequest), async (c) => {
    const { headers, response } = await emailLogin(c.req.valid("json"));
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, LoginResponse, response);
  })
  .post("/demo/:persona", validate("param", z.object({ persona: DemoPersona })), async (c) => {
    const { userId, redirectTo } = demoTarget(c.req.valid("param").persona);
    const { headers } = await auth.api.demoSignIn({ body: { userId }, returnHeaders: true });
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, DemoResponse, { redirectTo });
  })
  .post("/jury", async (c) => {
    const { userId, redirectTo } = await juryTarget();
    const { headers } = await auth.api.demoSignIn({ body: { userId }, returnHeaders: true });
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, DemoResponse, { redirectTo });
  })
  .post("/dev/scenario/:id", validate("param", z.object({ id: DevScenario })), async (c) => {
    const { userId, redirectTo } = await runDevScenario(c.req.valid("param").id);
    const { headers } = await auth.api.demoSignIn({ body: { userId }, returnHeaders: true });
    for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
    return reply(c, DevScenarioResponse, { ok: true as const, redirectTo });
  })
  .get("/me", async (c) => reply(c, Me, await getMe(c.get("viewer"))))
  .get("/jobs/:id", async (c) => {
    const viewer = c.get("viewer");
    if (!viewer) throw new ServiceError(401, "unauthorized", "Intră în cont mai întâi.");
    return reply(c, Job, await getJob(viewer, c.req.param("id")));
  });

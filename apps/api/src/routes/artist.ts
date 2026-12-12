import { Hono } from "hono";
import {
  AnswersResponse,
  PublishRequestBody,
  ShowList,
  ShowRequest,
  Show,
  AccountsRequest,
  AccountsResponse,
  Analytics,
  CalendarQuery,
  CalendarResponse,
  ConnectUrlQuery,
  ConnectUrlResponse,
  CreateTimelineRequest,
  CreateTimelineResponse,
  DecisionRequest,
  Home,
  JobAccepted,
  Ok,
  OnboardingAnswers,
  Platform,
  PlannedPost,
  PlannedPostPatch,
  Profile,
  ProfilePatch,
  RescheduleRequest,
  Timeline,
  TimelineAnswersRequest,
} from "@bckstage/core/contracts";
import * as svc from "@bckstage/core/services";
import type { Context } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

const artistOf = (c: Context<AppEnv>) => svc.requireArtist(c.get("viewer"));

/** Everything the artist app reads and writes (plan/08). */
export const artist = new Hono<AppEnv>()
  // ---- Onboarding and profile
  .get("/onboarding/connect-url", validate("query", ConnectUrlQuery), async (c) =>
    reply(c, ConnectUrlResponse, await svc.connectUrl(artistOf(c), c.req.valid("query").platform)),
  )
  // Called by the connect page after the OAuth redirect (additive, B6).
  // ---- Shows (concerts become calendar key moments, B5)
  .get("/shows", async (c) => reply(c, ShowList, await svc.listShows(artistOf(c))))
  .post("/shows", validate("json", ShowRequest), async (c) => reply(c, Show, await svc.createShow(artistOf(c), c.req.valid("json")), 201))
  .delete("/shows/:id", async (c) => reply(c, Ok, await svc.deleteShow(artistOf(c), c.req.param("id"))))
  .post("/onboarding/sync-accounts", async (c) => reply(c, AccountsResponse, await svc.syncAccounts(artistOf(c))))
  .post("/onboarding/accounts", validate("json", AccountsRequest), async (c) =>
    reply(c, AccountsResponse, await svc.saveAccounts(artistOf(c), c.req.valid("json"))),
  )
  // Remove one account from Profile (additive). Only accounts change; the rider and onboarding stay.
  .delete("/artist/accounts/:platform", validate("param", z.object({ platform: Platform })), async (c) =>
    reply(c, AccountsResponse, await svc.deleteAccount(artistOf(c), c.req.valid("param").platform)),
  )
  .post("/onboarding/analyze", async (c) => reply(c, JobAccepted, await svc.startAnalysis(artistOf(c)), 202))
  .post("/onboarding/answers", validate("json", OnboardingAnswers), async (c) =>
    reply(c, AnswersResponse, await svc.saveAnswers(artistOf(c), c.req.valid("json"))),
  )
  .get("/artist/profile", async (c) => reply(c, Profile, await svc.getProfile(artistOf(c))))
  .patch("/artist/profile", validate("json", ProfilePatch), async (c) =>
    reply(c, Profile, await svc.patchProfile(artistOf(c), c.req.valid("json"))),
  )
  // ---- Home and calendar
  .get("/home", async (c) => reply(c, Home, await svc.getHome(artistOf(c))))
  .get("/calendar", validate("query", CalendarQuery), async (c) => {
    const { from, to } = c.req.valid("query");
    return reply(c, CalendarResponse, { items: await svc.getCalendar(artistOf(c), from, to) });
  })
  // ---- Planner
  .post("/timelines", validate("json", CreateTimelineRequest), async (c) =>
    reply(c, CreateTimelineResponse, await svc.createTimeline(artistOf(c), c.req.valid("json")), 202),
  )
  .get("/timelines/:id", async (c) => reply(c, Timeline, await svc.getTimeline(artistOf(c), c.req.param("id"))))
  .post("/timelines/:id/answers", validate("json", TimelineAnswersRequest), async (c) =>
    reply(c, JobAccepted, await svc.answerTimeline(artistOf(c), c.req.param("id"), c.req.valid("json").answers), 202),
  )
  .post("/timelines/:id/accept-all", async (c) => reply(c, Timeline, await svc.acceptAll(artistOf(c), c.req.param("id"))))
  // ---- Planned posts (Review + Daily)
  .get("/planned-posts/:id", async (c) => reply(c, PlannedPost, await svc.getPlannedPost(artistOf(c), c.req.param("id"))))
  .patch("/planned-posts/:id", validate("json", PlannedPostPatch), async (c) =>
    reply(c, PlannedPost, await svc.patchPlannedPost(artistOf(c), c.req.param("id"), c.req.valid("json"))),
  )
  .post("/planned-posts/:id/decision", validate("json", DecisionRequest), async (c) =>
    reply(c, PlannedPost, await svc.decide(artistOf(c), c.req.param("id"), c.req.valid("json"))),
  )
  .post("/planned-posts/:id/undo", async (c) => reply(c, PlannedPost, await svc.undoDecision(artistOf(c), c.req.param("id"))))
  .post("/planned-posts/:id/reschedule", validate("json", RescheduleRequest), async (c) =>
    reply(c, PlannedPost, await svc.reschedule(artistOf(c), c.req.param("id"), c.req.valid("json").date)),
  )
  .post("/planned-posts/:id/caption", async (c) => reply(c, JobAccepted, await svc.startCaption(artistOf(c), c.req.param("id")), 202))
  .post("/planned-posts/:id/publish", async (c) => {
    // The body is optional (TikTok consent); an empty body means no options.
    const raw = await c.req.text();
    const parsed = PublishRequestBody.safeParse(raw ? JSON.parse(raw) : {});
    if (!parsed.success) throw new svc.ServiceError(400, "invalid_request", "Opțiuni de publicare greșite.");
    return reply(c, JobAccepted, await svc.startPublish(artistOf(c), c.req.param("id"), parsed.data), 202);
  })
  // ---- Analytics
  .get("/analytics", async (c) => reply(c, Analytics, await svc.getAnalytics(artistOf(c))));

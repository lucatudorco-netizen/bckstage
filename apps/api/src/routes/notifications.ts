import { Hono } from "hono";
import { NotificationList, NotificationSettings, Ok, PushPublicKey, PushSubscribeRequest } from "@bckstage/core/contracts";
import * as svc from "@bckstage/core/services";
import type { Context } from "hono";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

const artistOf = (c: Context<AppEnv>) => svc.requireArtist(c.get("viewer"));

const SettingsPatch = NotificationSettings.partial();

export const notifications = new Hono<AppEnv>()
  .get("/notifications", async (c) => reply(c, NotificationList, await svc.listNotifications(artistOf(c))))
  .get("/notifications/settings", async (c) => reply(c, NotificationSettings, await svc.getNotificationSettings(artistOf(c))))
  .patch("/notifications/settings", validate("json", SettingsPatch), async (c) =>
    reply(c, NotificationSettings, await svc.updateNotificationSettings(artistOf(c), c.req.valid("json"))),
  )
  .post("/notifications/:id/read", async (c) => reply(c, Ok, await svc.markRead(artistOf(c), c.req.param("id"))))
  .post("/push/subscribe", validate("json", PushSubscribeRequest), async (c) => {
    const viewer = c.get("viewer");
    if (!viewer) throw new svc.ServiceError(401, "unauthorized", "Intră în cont mai întâi.");
    return reply(c, Ok, await svc.subscribePush(viewer.userId, c.req.valid("json")));
  })
  .get("/push/public-key", (c) => reply(c, PushPublicKey, { key: process.env.VAPID_PUBLIC_KEY || null }));

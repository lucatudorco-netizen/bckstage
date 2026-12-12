import { Hono } from "hono";
import { InviteList, InviteRequest, InviteResponse, LabelArtistDetail, Roster } from "@bckstage/core/contracts";
import * as svc from "@bckstage/core/services";
import type { Context } from "hono";
import type { AppEnv } from "../env";
import { reply, validate } from "../lib/http";

const orgOf = (c: Context<AppEnv>) => svc.requireLabelAdmin(c.get("viewer"));

/** Label admin only. */
export const label = new Hono<AppEnv>()
  .get("/label/roster", async (c) => reply(c, Roster, await svc.getRoster(orgOf(c))))
  .get("/label/artists/:id", async (c) => reply(c, LabelArtistDetail, await svc.getLabelArtist(orgOf(c), c.req.param("id"))))
  .post("/label/invites", validate("json", InviteRequest), async (c) =>
    reply(c, InviteResponse, await svc.createInvite(c.get("viewer")!, orgOf(c), c.req.valid("json").email), 201),
  )
  .get("/label/invites", async (c) => reply(c, InviteList, await svc.listInvites(orgOf(c))));

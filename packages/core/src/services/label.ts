import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import type { Invite, InviteInfo, LabelArtistDetail, Roster, RosterArtist } from "../contracts";
import { createArtistForUser } from "../auth/hooks";
import { config } from "../config";
import { db } from "../db/client";
import { artists, invitation, member, organization, personas, plannedPosts, posts } from "../db/schema";
import { addDays, todayIn } from "../lib/dates";
import { acceleration, BREAKOUT_THRESHOLD, trendOf } from "../rules/breakoutRadar";
import { artistConsistency } from "./analytics";
import { goalsFor, headlineStats, mainPlatform } from "./artist";
import { conflict, notFound, ServiceError } from "./errors";
import { toArtistSummary, toCalendarItem, toPostSummary } from "./mappers";
import { orgSummary } from "./me";
import { metricLabel, metricSeries, stat } from "./metrics";
import type { Viewer } from "./viewer";

export async function getRoster(orgId: string): Promise<Roster> {
  const today = todayIn();
  const rows = await db.select().from(artists).where(eq(artists.orgId, orgId)).orderBy(asc(artists.name));
  const entries = await Promise.all(
    rows.map(async (a) => {
      const main = await mainPlatform(a.id);
      const series = await metricSeries({ artistId: a.id, platform: main, metric: "followers", label: metricLabel(main, "followers") });
      const points = series?.points ?? [];
      const [goal] = await goalsFor(a.id, true);
      const roster: RosterArtist = {
        artist: toArtistSummary(a),
        stats: [await stat({ artistId: a.id, platform: "spotify", metric: "monthly_listeners" }), await stat({ artistId: a.id, platform: main, metric: "followers" })],
        consistency: await artistConsistency(a.id, today),
        goal: goal ?? null,
        trend: trendOf(points),
      };
      return { roster, acceleration: acceleration(points), points, source: series?.source ?? ("demo" as const), capturedAt: series?.capturedAt ?? new Date().toISOString() };
    }),
  );
  return {
    org: await orgSummary(orgId),
    radar: entries
      .filter((e) => e.acceleration >= BREAKOUT_THRESHOLD)
      .sort((a, b) => b.acceleration - a.acceleration)
      .map((e) => ({ artist: e.roster.artist, acceleration: Number(e.acceleration.toFixed(2)), series: e.points, source: e.source, capturedAt: e.capturedAt })),
    artists: entries.map((e) => e.roster),
  };
}

export async function getLabelArtist(orgId: string, artistId: string): Promise<LabelArtistDetail> {
  const [a] = await db.select().from(artists).where(and(eq(artists.id, artistId), eq(artists.orgId, orgId)));
  if (!a) throw notFound("artist");
  const today = todayIn(a.timezone);
  const [stats, goals, consistency, calendarRows, postRows] = await Promise.all([
    headlineStats(a.id),
    goalsFor(a.id),
    artistConsistency(a.id, today),
    db
      .select()
      .from(plannedPosts)
      .where(and(eq(plannedPosts.artistId, a.id), gte(plannedPosts.date, addDays(today, -30)), lte(plannedPosts.date, addDays(today, 30))))
      .orderBy(asc(plannedPosts.date)),
    db.select().from(posts).where(eq(posts.artistId, a.id)).orderBy(desc(posts.postedAt)).limit(20),
  ]);
  return {
    artist: toArtistSummary(a),
    stats,
    goals,
    consistency,
    calendar: calendarRows
      .filter((r) => !["proposed", "rejected_by_critic", "pending_artist", "rejected"].includes(r.status))
      .map((r) => toCalendarItem(r, today)),
    posts: postRows.map(toPostSummary),
  };
}

const inviteUrl = (id: string) => `${config.appUrl}/invite/${id}`;

/**
 * Invite link for a new artist. Better Auth's invitation table needs an email;
 * link-only invites store "" (B1 replaces this with the organization plugin).
 */
export async function createInvite(viewer: Viewer, orgId: string, email?: string) {
  const id = randomUUID();
  await db.insert(invitation).values({
    id,
    organizationId: orgId,
    email: email ?? "",
    role: "member",
    status: "pending",
    expiresAt: new Date(Date.now() + 7 * 86_400_000),
    inviterId: viewer.userId,
  });
  return { url: inviteUrl(id) };
}

export async function listInvites(orgId: string): Promise<Invite[]> {
  const rows = await db.select().from(invitation).where(eq(invitation.organizationId, orgId)).orderBy(desc(invitation.createdAt));
  return rows.map((r) => ({
    id: r.id,
    email: r.email || null,
    url: inviteUrl(r.id),
    status: r.status === "pending" && r.expiresAt < new Date() ? "expired" : (r.status as Invite["status"]),
    createdAt: r.createdAt.toISOString(),
  }));
}


/** Public info for /invite/[token]. */
export async function getInviteInfo(id: string): Promise<InviteInfo> {
  const [row] = await db
    .select({ inv: invitation, org: organization })
    .from(invitation)
    .innerJoin(organization, eq(organization.id, invitation.organizationId))
    .where(eq(invitation.id, id));
  if (!row) throw notFound("This invite link doesn't exist. Ask your label for a new one.");
  const expired = row.inv.status === "pending" && row.inv.expiresAt < new Date();
  let status: InviteInfo["status"] = expired ? "expired" : (row.inv.status as InviteInfo["status"]);
  if (status === "pending" && (await seatsLeft(row.org.id, row.org.seats)) <= 0) status = "full";
  return { id, labelName: row.org.name, status };
}

async function seatsLeft(orgId: string, seats: number | null) {
  const members = await db.select({ id: member.id }).from(member).where(and(eq(member.organizationId, orgId), eq(member.role, "member")));
  return (seats ?? 100) - members.length;
}

/** Signed-in artist accepts a label invite: joins the org (takes a seat) and links their artist row. */
export async function acceptInvite(viewer: Viewer, id: string) {
  const info = await getInviteInfo(id);
  if (info.status === "full") throw conflict("no_seats", `${info.labelName} has no free seats right now.`);
  if (info.status !== "pending") throw conflict("invite_used", "This invite link was already used or has expired.");
  const [inv] = await db.select().from(invitation).where(eq(invitation.id, id));
  if (inv!.email && inv!.email.toLowerCase() !== viewer.email.toLowerCase()) {
    throw conflict("wrong_email", "This invite was sent to a different email address.");
  }
  const artistId = viewer.artistId ?? (await createArtistForUser({ id: viewer.userId, name: viewer.name }));
  await db.transaction(async (tx) => {
    await tx
      .insert(member)
      .values({ id: randomUUID(), organizationId: inv!.organizationId, userId: viewer.userId, role: "member", createdAt: new Date() })
      .onConflictDoNothing();
    await tx.update(artists).set({ orgId: inv!.organizationId }).where(eq(artists.id, artistId));
    await tx.update(invitation).set({ status: "accepted" }).where(eq(invitation.id, id));
  });
  const [persona] = await db.select({ id: personas.id }).from(personas).where(eq(personas.artistId, artistId)).limit(1);
  return { redirectTo: persona ? "/home" : "/onboarding/connect" };
}

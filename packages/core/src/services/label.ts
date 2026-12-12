import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import type { Invite, LabelArtistDetail, Roster, RosterArtist } from "../contracts";
import { config } from "../config";
import { db } from "../db/client";
import { artists, invitation, plannedPosts, posts } from "../db/schema";
import { addDays, todayIn } from "../lib/dates";
import { acceleration, BREAKOUT_THRESHOLD, trendOf } from "../rules/breakoutRadar";
import { artistConsistency } from "./analytics";
import { goalsFor, headlineStats, mainPlatform } from "./artist";
import { notFound } from "./errors";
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
      return { roster, acceleration: acceleration(points), points };
    }),
  );
  return {
    org: await orgSummary(orgId),
    radar: entries
      .filter((e) => e.acceleration >= BREAKOUT_THRESHOLD)
      .sort((a, b) => b.acceleration - a.acceleration)
      .map((e) => ({ artist: e.roster.artist, acceleration: Number(e.acceleration.toFixed(2)), series: e.points })),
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
      .where(and(eq(plannedPosts.artistId, a.id), gte(plannedPosts.date, addDays(today, -14)), lte(plannedPosts.date, addDays(today, 30))))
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

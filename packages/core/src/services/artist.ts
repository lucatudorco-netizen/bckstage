import { and, desc, eq, inArray } from "drizzle-orm";
import type { Goal, Platform, Stat } from "../contracts";
import { db } from "../db/client";
import { artists, goals, media, personas, plannedPosts, posts, publishJobs } from "../db/schema";
import { notFound } from "./errors";
import { toPlannedPost } from "./mappers";
import { latestMetric, stat } from "./metrics";

export async function getArtist(artistId: string) {
  const [a] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!a) throw notFound("artist");
  return a;
}

export async function latestPersona(artistId: string) {
  const [p] = await db.select().from(personas).where(eq(personas.artistId, artistId)).orderBy(desc(personas.version)).limit(1);
  return p ?? null;
}

/** Main platform: from the persona, else the first handle, else Instagram. */
export async function mainPlatform(artistId: string): Promise<Exclude<Platform, "spotify">> {
  const persona = await latestPersona(artistId);
  const fromPersona = persona?.sheet.audience.mainPlatform;
  const isSocial = (p: string): p is Exclude<Platform, "spotify"> => ["tiktok", "instagram", "youtube", "facebook"].includes(p);
  if (fromPersona && isSocial(fromPersona)) return fromPersona;
  const a = await getArtist(artistId);
  const first = Object.keys(a.handles).find(isSocial);
  return first ?? "instagram";
}

/** Goal metric is stored as "platform:metric", e.g. "spotify:streams". */
export const parseGoalMetric = (metric: string) => {
  const [platform, name] = metric.split(":") as [Platform, string];
  return { platform, metric: name ?? metric };
};

export async function goalsFor(artistId: string, onlyActive = false): Promise<Goal[]> {
  const rows = await db
    .select()
    .from(goals)
    .where(onlyActive ? and(eq(goals.artistId, artistId), eq(goals.status, "active")) : eq(goals.artistId, artistId))
    .orderBy(goals.deadline);
  return Promise.all(
    rows.map(async (g) => {
      const { platform, metric } = parseGoalMetric(g.metric);
      return {
        id: g.id,
        title: g.title,
        metric: g.metric,
        target: g.target,
        current: await latestMetric({ artistId, platform, metric, subject: g.subject }),
        subject: g.subject,
        deadline: g.deadline,
        status: g.status,
      };
    }),
  );
}

/**
 * The 3 numbers on Home: the goal's number (if we have it), monthly listeners,
 * followers and 7-day views on the main platform. Missing ones say so.
 */
export async function headlineStats(artistId: string, count = 3): Promise<Stat[]> {
  const main = await mainPlatform(artistId);
  const [goal] = await goalsFor(artistId, true);
  const candidates: Stat[] = [];
  if (goal?.current) {
    const { platform, metric } = parseGoalMetric(goal.metric);
    candidates.push(await stat({ artistId, platform, metric, subject: goal.subject }));
  }
  candidates.push(await stat({ artistId, platform: "spotify", metric: "monthly_listeners" }));
  candidates.push(await stat({ artistId, platform: main, metric: "followers" }));
  candidates.push(await stat({ artistId, platform: main, metric: "views_7d" }));
  const seen = new Set<string>();
  return candidates.filter((s) => !seen.has(s.key) && seen.add(s.key)).slice(0, count);
}

/** Planned posts with their media and publish records, in contract shape. */
export async function hydratePlannedPosts(rows: (typeof plannedPosts.$inferSelect)[]) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [m, p] = await Promise.all([
    db.select().from(media).where(inArray(media.plannedPostId, ids)).orderBy(media.createdAt),
    db.select().from(publishJobs).where(inArray(publishJobs.plannedPostId, ids)).orderBy(publishJobs.createdAt),
  ]);
  const externalIds = p.filter((x) => x.status === "posted" && x.externalPostId).map((x) => x.externalPostId!);
  const real = externalIds.length ? await db.select().from(posts).where(inArray(posts.externalId, externalIds)) : [];
  return rows.map((r) => {
    const pub = p.filter((x) => x.plannedPostId === r.id);
    const results = real.filter((post) => pub.some((x) => x.externalPostId === post.externalId && x.platform === post.platform));
    return toPlannedPost(r, { media: m.filter((x) => x.plannedPostId === r.id), publish: pub, results });
  });
}

export async function getPlannedPostRow(artistId: string, id: string) {
  const [row] = await db.select().from(plannedPosts).where(and(eq(plannedPosts.id, id), eq(plannedPosts.artistId, artistId)));
  if (!row) throw notFound("post");
  return row;
}

export async function getPlannedPost(artistId: string, id: string) {
  const [post] = await hydratePlannedPosts([await getPlannedPostRow(artistId, id)]);
  return post!;
}

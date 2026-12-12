/**
 * analytics.daily (06:00 Europe/Bucharest): snapshots for every artist,
 * trends, key moments (milestones), and the day's mascot message +
 * recommendation, precomputed into daily_insights for instant reads.
 */
import { and, asc, desc, eq, gte, inArray, isNotNull, lt } from "drizzle-orm";
import { agents } from "../agents";
import type { DataRef } from "../contracts";
import { db } from "../db/client";
import { artists, dailyInsights, goals, metricSnapshots, plannedPosts, releases, trends } from "../db/schema";
import { getTrendSource } from "../integrations";
import { addDays, todayIn } from "../lib/dates";
import { demoId } from "../lib/demo-id";
import type { JobRun } from "../jobs/run";
import { crossedThreshold, formatCount, releaseAnniversaries } from "../rules/keyMoments";
import { getAnalytics } from "../services/analytics";
import { metricLabel, metricNoun, platformName } from "../services/metrics";
import { formatName, vsUsual } from "../agents/refs";
import { notify } from "../services/notify";
import { buildArtistStats } from "./artistStats";
import { latestPersonaRow, trendsFor } from "./common";
import { ingestArtist } from "./ingest";

/** Milestones and anniversaries become key_moment items (idempotent ids). */
async function detectKeyMoments(artistId: string, today: string) {
  const series = await db
    .select()
    .from(metricSnapshots)
    .where(and(eq(metricSnapshots.artistId, artistId), gte(metricSnapshots.capturedAt, new Date(Date.now() - 3 * 86_400_000))))
    .orderBy(asc(metricSnapshots.capturedAt));
  const groups = new Map<string, typeof series>();
  for (const m of series) groups.set(`${m.platform}|${m.metric}|${m.subject ?? ""}`, [...(groups.get(`${m.platform}|${m.metric}|${m.subject ?? ""}`) ?? []), m]);
  for (const [key, rows] of groups) {
    const crossed = crossedThreshold(rows.map((r) => ({ date: todayIn(undefined, r.capturedAt), value: r.value })));
    if (!crossed) continue;
    const r = rows[0]!;
    const noun = metricNoun(r.metric);
    const title = r.subject
      ? `${r.subject} a trecut de ${formatCount(crossed.threshold)} ${noun}`
      : r.metric === "monthly_listeners"
        ? `Ai trecut de ${formatCount(crossed.threshold)} ${noun}`
        : `Ai trecut de ${formatCount(crossed.threshold)} ${noun} pe ${platformName(r.platform)}`;
    const id = demoId(`moment/${artistId}/${key}/${crossed.threshold}`);
    const inserted = await db
      .insert(plannedPosts)
      .values({ id, artistId, date: crossed.date, title, why: "Bun moment să le mulțumești celor care te-au adus aici.", kind: "key_moment", status: "approved" })
      .onConflictDoNothing()
      .returning({ id: plannedPosts.id });
    if (inserted.length) {
      await notify({ artistId, type: "milestone", title, body: "Mulțumește-le fanilor cât e proaspăt.", deepLink: "/analytics", dedupeKey: `milestone:${id}` });
    }
  }
  const rel = await db.select().from(releases).where(eq(releases.artistId, artistId));
  for (const a of releaseAnniversaries(rel.map((r) => ({ title: r.title, releaseDate: r.releaseDate })), today, addDays(today, 30))) {
    await db
      .insert(plannedPosts)
      .values({
        id: demoId(`anniversary/${artistId}/${a.title}/${a.years}`),
        artistId,
        date: a.date,
        title: `„${a.title}” împlinește ${a.years === 1 ? "un an" : `${a.years} ani`}`,
        why: "Aniversarea lansării e un motiv bun s-o cânți din nou.",
        kind: "key_moment",
        status: "approved",
      })
      .onConflictDoNothing();
  }
}

export async function insightsFor(artistId: string, today: string) {
  const [stats, persona, todayRows, missedRows, deadlineRows, goalRows] = await Promise.all([
    buildArtistStats(artistId),
    latestPersonaRow(artistId),
    db.select().from(plannedPosts).where(and(eq(plannedPosts.artistId, artistId), eq(plannedPosts.date, today), eq(plannedPosts.kind, "content"))),
    db
      .select()
      .from(plannedPosts)
      .where(and(eq(plannedPosts.artistId, artistId), eq(plannedPosts.kind, "content"), eq(plannedPosts.date, addDays(today, -1)), inArray(plannedPosts.status, ["missed", "approved"])))
      .orderBy(desc(plannedPosts.date)),
    db
      .select()
      .from(plannedPosts)
      .where(and(eq(plannedPosts.artistId, artistId), eq(plannedPosts.kind, "deadline"), gte(plannedPosts.date, today)))
      .orderBy(asc(plannedPosts.date))
      .limit(1),
    db.select().from(goals).where(and(eq(goals.artistId, artistId), eq(goals.status, "active"))).limit(1),
  ]);
  const [artist] = await db.select().from(artists).where(eq(artists.id, artistId));
  const goal = goalRows[0];
  const [goalPlatform, goalMetric] = (goal?.metric ?? ":").split(":");
  const goalCurrent = goal ? stats.metrics.find((m) => m.platform === goalPlatform && m.metric === goalMetric && (m.subject ?? null) === (goal.subject ?? null)) : undefined;
  const refs: DataRef[] = [
    ...stats.formats.slice(0, 2).map((f) => ({ type: "metric" as const, id: `${artistId}:format:${f.format}`, label: `${formatName(f.format)}: ${vsUsual(f.medianMultiple)}` })),
    ...stats.metrics.slice(0, 3).map((m) => ({ type: "metric" as const, id: `${artistId}:${m.metric}${m.subject ? `:${m.subject}` : ""}`, label: `${metricLabel(m.platform as never, m.metric, m.subject)}: ${Math.round(m.value).toLocaleString("ro-RO")}` })),
  ];
  const t = todayRows[0];
  const missed = missedRows[0];
  return agents.dailyInsights(
    { artistId },
    {
      persona: persona?.sheet ?? null,
      stats,
      today,
      todayPost: t ? { id: t.id, title: t.title, format: t.format, status: t.status } : null,
      missedYesterday: missed ? { id: missed.id, title: missed.title } : null,
      nextDeadline: deadlineRows[0] ? { date: deadlineRows[0].date, title: deadlineRows[0].title } : null,
      goal: goal ? { title: goal.title, target: goal.target, current: goalCurrent?.value ?? null } : null,
      trends: await trendsFor(artist?.genre ?? "", { real: Boolean(artist && !artist.isDemo && !artist.demoKey) }),
      refs,
    },
  );
}

export async function analyticsDaily(job: JobRun) {
  // insightsOnly: right after onboarding, write today's tip from the data just read (no re-scrape, no trends).
  const input = job.input<{ artistId?: string; insightsOnly?: boolean }>();
  const list = input.artistId
    ? await db.select().from(artists).where(eq(artists.id, input.artistId))
    : await db.select().from(artists).where(isNotNull(artists.userId));

  if (input.insightsOnly) {
    await job.skip("snapshots");
    await job.skip("trends");
  }
  if (!input.insightsOnly) await job.step("snapshots", async () => {
    for (const a of list) {
      try {
        await ingestArtist(a.id, { daily: true });
      } catch (err) {
        console.warn(`[analytics.daily] ingest ${a.name}: ${(err as Error).message}`);
      }
    }
  });

  if (!input.insightsOnly) await job.step("trends", async () => {
    try {
      const genres = [...new Set(list.map((a) => a.genre))];
      const items = await getTrendSource().fetchTrends({ region: "RO", genres });
      if (items.length) await db.insert(trends).values(items);
    } catch (err) {
      console.warn(`[analytics.daily] trends: ${(err as Error).message}`);
    }
  });

  await job.step("insights", async () => {
    for (const a of list) {
      const today = todayIn(a.timezone);
      try {
        await detectKeyMoments(a.id, today);
        const out = await insightsFor(a.id, today);
        const analytics = await getAnalytics(a.id);
        await db
          .insert(dailyInsights)
          .values({ artistId: a.id, day: today, mascotMessage: out.mascotMessage, recommendations: out.recommendations, analytics })
          .onConflictDoUpdate({
            target: [dailyInsights.artistId, dailyInsights.day],
            set: { mascotMessage: out.mascotMessage, recommendations: out.recommendations, analytics, createdAt: new Date() },
          });
      } catch (err) {
        console.warn(`[analytics.daily] insights ${a.name}: ${(err as Error).message}`);
      }
    }
  });
  await job.done({ artists: list.length });
}

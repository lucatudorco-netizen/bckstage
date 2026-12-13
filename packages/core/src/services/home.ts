import { and, asc, desc, eq, gt, gte, inArray, lte } from "drizzle-orm";
import type { CalendarItemKind, Home, MascotMessage, WeekDay } from "../contracts";
import { db } from "../db/client";
import { dailyInsights, plannedPosts, timelines } from "../db/schema";
import { addDays, todayIn } from "../lib/dates";
import { getArtist, goalsFor, headlineStats, hydratePlannedPosts } from "./artist";
import { effectiveStatus } from "./mappers";

function greeting(name: string, tz: string, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(now));
  const part = hour < 5 ? "Salut" : hour < 12 ? "Bună dimineața" : hour < 18 ? "Bună ziua" : "Bună seara";
  return `${part}, ${name}`;
}

export async function latestInsights(artistId: string) {
  const [row] = await db
    .select()
    .from(dailyInsights)
    .where(eq(dailyInsights.artistId, artistId))
    .orderBy(desc(dailyInsights.day))
    .limit(1);
  return row ?? null;
}

const FALLBACK_MASCOT: MascotMessage = {
  text: "Încă îți citesc cifrele. Primul sfat vine mâine dimineață.",
  pose: "thinking",
  deepLink: null,
};

export async function getHome(artistId: string): Promise<Home> {
  const artist = await getArtist(artistId);
  const today = todayIn(artist.timezone);
  // The strip shows the next seven days from today (the calendar tab is gone, so this is where upcoming posts live).
  const first = today;
  const last = addDays(today, 6);

  const [insights, stats, goals, weekRows, todayRows, nextRows] = await Promise.all([
    latestInsights(artistId),
    headlineStats(artistId),
    goalsFor(artistId, true),
    db
      .select()
      .from(plannedPosts)
      .where(and(eq(plannedPosts.artistId, artistId), gte(plannedPosts.date, first), lte(plannedPosts.date, last))),
    db
      .select()
      .from(plannedPosts)
      .where(and(eq(plannedPosts.artistId, artistId), eq(plannedPosts.date, today), eq(plannedPosts.kind, "content")))
      .orderBy(asc(plannedPosts.time))
      .limit(1),
    db
      .select()
      .from(plannedPosts)
      .where(
        and(
          eq(plannedPosts.artistId, artistId),
          gt(plannedPosts.date, today),
          eq(plannedPosts.kind, "content"),
          inArray(plannedPosts.status, ["approved", "media_ready"]),
        ),
      )
      .orderBy(asc(plannedPosts.date), asc(plannedPosts.time))
      .limit(1),
  ]);

  const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(first, i);
    const rows = weekRows.filter((r) => r.date === date && r.status !== "rejected" && r.status !== "rejected_by_critic");
    const content = rows.find((r) => r.kind === "content");
    const kinds = new Set<CalendarItemKind>();
    for (const r of rows) {
      if (r.kind === "content") kinds.add(effectiveStatus(r, today) === "missed" ? "missed" : "post");
      else kinds.add(r.kind);
    }
    return { date, isToday: date === today, kinds: [...kinds], postStatus: content ? effectiveStatus(content, today) : null, postId: content?.id ?? null };
  });

  const [todayPost] = await hydratePlannedPosts(todayRows);
  const [nextPost] = await hydratePlannedPosts(nextRows);
  return {
    greeting: greeting(artist.name, artist.timezone),
    mascotMessage: insights?.mascotMessage ?? FALLBACK_MASCOT,
    stats: [...stats, ...Array.from({ length: 3 - stats.length }, () => stats[0]!)].slice(0, 3),
    goal: goals[0] ?? null,
    week,
    today: todayPost ?? null,
    next: nextPost ?? null,
    recommendation: insights?.recommendations[0] ?? null,
    reviewTimelineId: await reviewTimelineFor(artistId),
  };
}

async function reviewTimelineFor(artistId: string): Promise<string | null> {
  const [row] = await db
    .select({ id: timelines.id })
    .from(timelines)
    .where(and(eq(timelines.artistId, artistId), eq(timelines.status, "review")))
    .orderBy(desc(timelines.createdAt))
    .limit(1);
  return row?.id ?? null;
}

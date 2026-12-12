/**
 * reminders.tick (every 15 min): flips overdue posts to missed and creates
 * the notifications from plan/07 §5, then delivers pushes (max 2/day, quiet hours).
 */
import { and, desc, eq, gte, isNotNull, lte } from "drizzle-orm";
import { db } from "../db/client";
import { artists, plannedPosts, posts } from "../db/schema";
import { addDays, todayIn, zonedInstant } from "../lib/dates";
import type { JobRun } from "../jobs/run";
import { daysQuiet, overduePosts, quietThreshold } from "../rules/missedDays";
import { bestSlots, postsPerWeek } from "../rules/stats";
import { deliverPushes, notify } from "../services/notify";

const hourMinus = (hhmm: string, hours: number) => {
  const [h, m] = hhmm.split(":").map(Number);
  const total = Math.max(9 * 60, ((h ?? 12) - hours) * 60 + (m ?? 0));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

export async function remindersForArtist(a: typeof artists.$inferSelect, now = new Date()) {
  const today = todayIn(a.timezone, now);
  const rows = await db
    .select()
    .from(plannedPosts)
    .where(and(eq(plannedPosts.artistId, a.id), gte(plannedPosts.date, addDays(today, -7)), lte(plannedPosts.date, addDays(today, 1))));

  // Missed posts → status + notification next day at 10:00.
  for (const p of overduePosts(rows, today)) {
    await db.update(plannedPosts).set({ status: "missed" }).where(eq(plannedPosts.id, p.id));
    await notify({
      artistId: a.id,
      type: "missed_post",
      title: "You missed a post",
      body: `${p.title} didn't go out. Move it to tomorrow?`,
      deepLink: `/post/${p.id}`,
      plannedPostId: p.id,
      dueAt: zonedInstant(addDays(p.date, 1), "10:00", a.timezone),
      dedupeKey: `missed_post:${p.id}`,
    });
  }

  // Post day: the artist's best hour minus 3h (not before 09:00).
  const recentPosts = await db
    .select({ id: posts.id, format: posts.format, platform: posts.platform, views: posts.views, postedAt: posts.postedAt })
    .from(posts)
    .where(and(eq(posts.artistId, a.id), gte(posts.postedAt, new Date(now.getTime() - 60 * 86_400_000))))
    .orderBy(desc(posts.postedAt));
  const slot = bestSlots(recentPosts, a.timezone)[0];
  for (const p of rows.filter((r) => r.kind === "content" && r.date === today && ["approved", "media_ready"].includes(r.status))) {
    const at = hourMinus(p.time ?? slot?.hour ?? "18:00", 3);
    await notify({
      artistId: a.id,
      type: "post_day",
      title: "Today's post",
      body: p.title,
      deepLink: `/post/${p.id}`,
      plannedPostId: p.id,
      dueAt: zonedInstant(today, at, a.timezone),
      dedupeKey: `post_day:${p.id}:${today}`,
    });
  }

  // Deadline tomorrow, at 10:00 today.
  for (const d of rows.filter((r) => r.kind === "deadline" && r.date === addDays(today, 1))) {
    await notify({
      artistId: a.id,
      type: "deadline_tomorrow",
      title: "Tomorrow's deadline",
      body: d.title,
      deepLink: `/calendar?date=${d.date}`,
      plannedPostId: d.id,
      dueAt: zonedInstant(today, "10:00", a.timezone),
      dedupeKey: `deadline_tomorrow:${d.id}`,
    });
  }

  // Quiet streak: N days without a post, N from the artist's own rhythm.
  const last = recentPosts[0];
  const quiet = daysQuiet(last ? todayIn(a.timezone, last.postedAt) : null, today);
  const n = quietThreshold(postsPerWeek(recentPosts));
  if (quiet !== null && quiet >= n) {
    await notify({
      artistId: a.id,
      type: "quiet_streak",
      title: `${quiet} days quiet`,
      body: "One clip in your best format tonight keeps the momentum going.",
      deepLink: "/home",
      dueAt: zonedInstant(today, "12:00", a.timezone),
      dedupeKey: `quiet_streak:${a.id}:${today}`,
    });
  }
}

export async function remindersTick(job: JobRun) {
  const list = await db.select().from(artists).where(isNotNull(artists.userId));
  await job.step("reminders", async () => {
    for (const a of list) {
      try {
        await remindersForArtist(a);
      } catch (err) {
        console.warn(`[reminders.tick] ${a.name}: ${(err as Error).message}`);
      }
    }
  });
  const pushed = await deliverPushes();
  await job.done({ artists: list.length, pushed: pushed.sent });
}


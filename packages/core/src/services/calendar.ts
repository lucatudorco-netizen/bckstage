import { and, asc, eq, gte, lte, ne } from "drizzle-orm";
import type { CalendarItem, PlannedPost } from "../contracts";
import { db } from "../db/client";
import { plannedPosts } from "../db/schema";
import { todayIn } from "../lib/dates";
import { getArtist, getPlannedPost, getPlannedPostRow } from "./artist";
import { badRequest, conflict } from "./errors";
import { toCalendarItem } from "./mappers";

/** Planned posts that live on the calendar (not the ones still in review or rejected). */
const ON_CALENDAR = ["approved", "media_ready", "publishing", "posted", "missed"] as const;

export async function getCalendar(artistId: string, from: string, to: string): Promise<CalendarItem[]> {
  if (from > to) throw badRequest("bad_range", "Data de început trebuie să fie înainte de final.");
  const artist = await getArtist(artistId);
  const today = todayIn(artist.timezone);
  const rows = await db
    .select()
    .from(plannedPosts)
    .where(and(eq(plannedPosts.artistId, artistId), gte(plannedPosts.date, from), lte(plannedPosts.date, to), ne(plannedPosts.status, "rejected")))
    .orderBy(asc(plannedPosts.date), asc(plannedPosts.time));
  return rows.filter((r) => (ON_CALENDAR as readonly string[]).includes(r.status)).map((r) => toCalendarItem(r, today));
}

/** "Move to tomorrow": content posts only; a missed post comes back as approved. */
export async function reschedule(artistId: string, id: string, date: string): Promise<PlannedPost> {
  const row = await getPlannedPostRow(artistId, id);
  const artist = await getArtist(artistId);
  if (row.kind !== "content") throw conflict("not_movable", "Doar postările se pot muta.");
  if (["posted", "publishing"].includes(row.status)) throw conflict("already_posted", "Postarea a fost deja publicată.");
  const today = todayIn(artist.timezone);
  // Undo: moving back to the day it had before the last move is allowed even if that day has passed.
  const isUndo = row.rescheduledFrom !== null && date === row.rescheduledFrom;
  if (date < today && !isUndo) throw badRequest("past_date", "Alege azi sau o zi de după.");
  const movable = row.status === "missed" || row.status === "approved";
  const status = movable ? (date < today ? "missed" : "approved") : row.status;
  await db
    .update(plannedPosts)
    .set({ date, status, rescheduledFrom: isUndo ? null : row.date })
    .where(eq(plannedPosts.id, id));
  return getPlannedPost(artistId, id);
}

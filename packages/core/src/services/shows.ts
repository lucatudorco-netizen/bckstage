/**
 * Concerts (B5). Each show is mirrored as a key_moment on the calendar, so the
 * planner sees it as a fixed date and the calendar shows it.
 */
import { and, asc, eq } from "drizzle-orm";
import type { Show, ShowRequest } from "../contracts";
import type { z } from "zod";
import { db } from "../db/client";
import { plannedPosts, shows } from "../db/schema";
import { demoId } from "../lib/demo-id";
import { isTopCity, showMoment } from "../rules/keyMoments";
import { latestPersona } from "./artist";
import { notFound } from "./errors";

const momentId = (showId: string) => demoId(`show/${showId}`);

async function topCitiesOf(artistId: string) {
  const persona = await latestPersona(artistId);
  return persona?.sheet.audience.topCities ?? [];
}

const toShow = (s: typeof shows.$inferSelect, top: string[]): Show => ({
  id: s.id,
  date: s.date,
  city: s.city,
  venue: s.venue,
  ticketUrl: s.ticketUrl,
  topCity: isTopCity(s.city, top),
});

export async function listShows(artistId: string): Promise<Show[]> {
  const [rows, top] = await Promise.all([
    db.select().from(shows).where(eq(shows.artistId, artistId)).orderBy(asc(shows.date)),
    topCitiesOf(artistId),
  ]);
  return rows.map((r) => toShow(r, top));
}

/** Writes (or rewrites) the calendar key moment of a show. */
export async function syncShowMoment(artistId: string, show: typeof shows.$inferSelect, top?: string[]) {
  const cities = top ?? (await topCitiesOf(artistId));
  const topCity = isTopCity(show.city, cities);
  const text = showMoment(show, topCity);
  await db
    .insert(plannedPosts)
    .values({ id: momentId(show.id), artistId, date: show.date, title: text.title, why: text.why, kind: "key_moment", status: "approved" })
    .onConflictDoUpdate({ target: plannedPosts.id, set: { date: show.date, title: text.title, why: text.why } });
}

export async function createShow(artistId: string, body: z.infer<typeof ShowRequest>): Promise<Show> {
  const [row] = await db
    .insert(shows)
    .values({ artistId, date: body.date, city: body.city.trim(), venue: body.venue?.trim() || null, ticketUrl: body.ticketUrl ?? null })
    .returning();
  const top = await topCitiesOf(artistId);
  await syncShowMoment(artistId, row!, top);
  return toShow(row!, top);
}

export async function deleteShow(artistId: string, id: string) {
  const deleted = await db.delete(shows).where(and(eq(shows.id, id), eq(shows.artistId, artistId))).returning({ id: shows.id });
  if (!deleted.length) throw notFound("show");
  await db.delete(plannedPosts).where(and(eq(plannedPosts.id, momentId(id)), eq(plannedPosts.artistId, artistId)));
  return { ok: true as const };
}

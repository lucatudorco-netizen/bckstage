import { desc, eq } from "drizzle-orm";
import type { PlannedPostDraft, PublishPlatform } from "../contracts";
import type { PreferenceInput, TrendInput } from "../agents/types";
import { db } from "../db/client";
import { artists, personas, preferences, trends } from "../db/schema";
import { JobFailure } from "../jobs/run";

export async function requireArtistRow(artistId: string) {
  const [a] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!a) throw new JobFailure("no_artist", "We couldn't find this artist.");
  return a;
}

export async function latestPersonaRow(artistId: string) {
  const [p] = await db.select().from(personas).where(eq(personas.artistId, artistId)).orderBy(desc(personas.version)).limit(1);
  return p ?? null;
}

export async function preferencesFor(artistId: string): Promise<PreferenceInput[]> {
  const rows = await db.select().from(preferences).where(eq(preferences.artistId, artistId));
  return rows.map((p) => ({ kind: p.kind, value: p.value, learnedFrom: p.learnedFrom }));
}

/** `real`: a non-demo artist never gets simulated trends (source "demo") as advice. */
export async function trendsFor(genre: string, opts: { real?: boolean } = {}): Promise<TrendInput[]> {
  const rows = await db.select().from(trends).orderBy(desc(trends.capturedAt)).limit(opts.real ? 200 : 50);
  return rows
    .filter((t) => !opts.real || t.source !== "demo")
    .slice(0, 50)
    .filter((t) => !t.genre || t.genre.toLowerCase() === genre.toLowerCase())
    .map((t) => ({ id: t.id, platform: t.platform, kind: t.kind, name: t.name, genre: t.genre, growth: t.growth }));
}

const PUBLISH: PublishPlatform[] = ["tiktok", "instagram", "youtube", "facebook"];
export const toPublishPlatforms = (list: string[]) =>
  [...new Set(list.map((p) => p.toLowerCase()).filter((p): p is PublishPlatform => (PUBLISH as string[]).includes(p)))];

export const validTime = (t: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : null);
export const validDate = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);

/** Row values for a planned post coming out of the planner. */
export function draftToRow(d: PlannedPostDraft, base: { artistId: string; timelineId: string; fallbackDate: string }) {
  return {
    artistId: base.artistId,
    timelineId: base.timelineId,
    date: validDate(d.date) ?? base.fallbackDate,
    time: validTime(d.time),
    platforms: toPublishPlatforms(d.platforms),
    format: d.format,
    title: d.title,
    script: d.script,
    caption: d.caption,
    hashtags: d.hashtags,
    why: d.why,
    dataRefs: d.dataRefs,
    servesGoal: d.servesGoal,
    kind: "content" as const,
  };
}


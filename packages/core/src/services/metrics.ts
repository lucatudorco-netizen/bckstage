import { and, asc, desc, eq, gte, isNull } from "drizzle-orm";
import type { Metric, Platform, Series, Stat } from "../contracts";
import { db } from "../db/client";
import { metricSnapshots } from "../db/schema";
import { addDays, todayIn, zonedInstant } from "../lib/dates";

type Key = { artistId: string; platform: Platform; metric: string; subject?: string | null };

const where = (k: Key) =>
  and(
    eq(metricSnapshots.artistId, k.artistId),
    eq(metricSnapshots.platform, k.platform),
    eq(metricSnapshots.metric, k.metric),
    k.subject ? eq(metricSnapshots.subject, k.subject) : isNull(metricSnapshots.subject),
  );

/** Latest value with its 7-day change. Null when we have no snapshot at all. */
export async function latestMetric(k: Key): Promise<Metric | null> {
  const rows = await db.select().from(metricSnapshots).where(where(k)).orderBy(desc(metricSnapshots.capturedAt)).limit(1);
  const last = rows[0];
  if (!last) return null;
  const weekAgo = new Date(last.capturedAt.getTime() - 7 * 86_400_000);
  const [prev] = await db
    .select()
    .from(metricSnapshots)
    .where(and(where(k), gte(metricSnapshots.capturedAt, new Date(weekAgo.getTime() - 12 * 3_600_000))))
    .orderBy(asc(metricSnapshots.capturedAt))
    .limit(1);
  const delta = prev && prev.id !== last.id && prev.value > 0 ? (last.value - prev.value) / prev.value : null;
  return { value: last.value, delta7d: delta, source: last.source, capturedAt: last.capturedAt.toISOString() };
}

/** Daily series for the last `days` days (one point per day, latest of the day). */
export async function metricSeries(k: Key & { label: string }, days = 30): Promise<Series | null> {
  const since = zonedInstant(addDays(todayIn(), -(days - 1)), "00:00");
  const rows = await db
    .select()
    .from(metricSnapshots)
    .where(and(where(k), gte(metricSnapshots.capturedAt, since)))
    .orderBy(asc(metricSnapshots.capturedAt));
  if (!rows.length) return null;
  const byDay = new Map<string, number>();
  for (const r of rows) byDay.set(todayIn(undefined, r.capturedAt), r.value);
  const last = rows[rows.length - 1]!;
  return {
    platform: k.platform,
    metric: k.metric,
    label: k.label,
    points: [...byDay].map(([date, value]) => ({ date, value })),
    source: last.source,
    capturedAt: last.capturedAt.toISOString(),
  };
}

const PLATFORM_NAME: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  spotify: "Spotify",
  facebook: "Facebook",
};
export const platformName = (p: Platform) => PLATFORM_NAME[p];

/** Romanian metric names (plan/20 glossary): label + the "we don't have your …" phrase. */
const METRIC_NAME: Record<string, { name: string; yours: string }> = {
  followers: { name: "urmăritori", yours: "urmăritorii tăi" },
  subscribers: { name: "abonați", yours: "abonații tăi" },
  monthly_listeners: { name: "ascultători lunari", yours: "ascultătorii tăi lunari" },
  views_7d: { name: "vizualizări în 7 zile", yours: "vizualizările tale din ultimele 7 zile" },
  streams: { name: "stream-uri", yours: "stream-urile" },
  song_streams: { name: "stream-uri", yours: "stream-urile" },
};
/** "urmăritori", "stream-uri"… (lowercase noun). */
export const metricNoun = (metric: string) => METRIC_NAME[metric]?.name ?? metric.replace(/_/g, " ");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function metricLabel(platform: Platform, metric: string, subject?: string | null) {
  const name = METRIC_NAME[metric]?.name ?? metric.replace(/_/g, " ");
  if (subject) return `${cap(name)} ${subject}`;
  if (metric === "monthly_listeners") return "Ascultători lunari";
  return `${cap(name)} ${platformName(platform)}`;
}

/** "Nu avem încă vizualizările tale din ultimele 7 zile de pe TikTok." */
function missingText(platform: Platform, metric: string, subject?: string | null) {
  const yours = METRIC_NAME[metric]?.yours ?? metric.replace(/_/g, " ");
  if (subject) return `Nu avem încă ${yours} pentru ${subject}.`;
  if (metric === "monthly_listeners") return `Nu avem încă ${yours}.`;
  return `Nu avem încă ${yours} de pe ${platformName(platform)}.`;
}

/** A Stat, honest when missing: "Nu avem încă urmăritorii tăi de pe TikTok." */
export async function stat(k: Key): Promise<Stat> {
  const metric = await latestMetric(k);
  const label = metricLabel(k.platform, k.metric, k.subject);
  return {
    key: [k.platform, k.metric, k.subject].filter(Boolean).join(":"),
    label,
    metric,
    missingMessage: metric ? null : missingText(k.platform, k.metric, k.subject),
  };
}

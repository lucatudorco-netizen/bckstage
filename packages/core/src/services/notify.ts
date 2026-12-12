/**
 * Creates inbox notifications (deduplicated) and delivers Web Push with the
 * rules from plan/07 §5: max 2 pushes per day, quiet hours, per-type opt-out.
 */
import { and, eq, gte, isNotNull, isNull, lte } from "drizzle-orm";
import type { NotificationType } from "../contracts";
import { db } from "../db/client";
import { artists, notifications, notificationSettings, pushSubscriptions } from "../db/schema";
import { getPushSender } from "../integrations";
import { todayIn, zonedInstant } from "../lib/dates";

export async function notify(n: {
  artistId: string;
  type: NotificationType;
  title: string;
  body: string;
  deepLink: string;
  plannedPostId?: string | null;
  dueAt?: Date;
  dedupeKey?: string;
}) {
  await db
    .insert(notifications)
    .values({
      artistId: n.artistId,
      type: n.type,
      title: n.title,
      body: n.body,
      deepLink: n.deepLink,
      plannedPostId: n.plannedPostId ?? null,
      dueAt: n.dueAt ?? new Date(),
      dedupeKey: n.dedupeKey ?? null,
    })
    .onConflictDoNothing({ target: notifications.dedupeKey });
}

const MAX_PUSH_PER_DAY = 2;

function minutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Quiet hours may wrap midnight (22:00–09:00). */
export function inQuietHours(now: Date, tz: string, start: string, end: string) {
  const local = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const t = minutes(local);
  const s = minutes(start);
  const e = minutes(end);
  return s <= e ? t >= s && t < e : t >= s || t < e;
}

/** Sends due, unpushed notifications. Ones that can't be pushed stay in the inbox only. */
export async function deliverPushes(now = new Date()) {
  const sender = getPushSender();
  const due = await db
    .select({ n: notifications, a: artists })
    .from(notifications)
    .innerJoin(artists, eq(artists.id, notifications.artistId))
    .where(and(isNull(notifications.pushedAt), isNull(notifications.readAt), lte(notifications.dueAt, now), isNotNull(artists.userId)));
  let sent = 0;
  for (const { n, a } of due) {
    // Only push recent events; older ones are inbox-only.
    if (now.getTime() - n.dueAt.getTime() > 6 * 3_600_000) continue;
    const [settings] = await db.select().from(notificationSettings).where(eq(notificationSettings.artistId, a.id));
    if (settings?.disabledTypes.includes(n.type)) continue;
    if (inQuietHours(now, a.timezone, settings?.quietStart ?? "22:00", settings?.quietEnd ?? "09:00")) continue;
    const dayStart = zonedInstant(todayIn(a.timezone, now), "00:00", a.timezone);
    const pushedToday = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.artistId, a.id), gte(notifications.pushedAt, dayStart)));
    if (pushedToday.length >= MAX_PUSH_PER_DAY) continue;
    if (!sender.enabled) continue;
    const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, a.userId!));
    if (!subs.length) continue;
    let delivered = false;
    for (const sub of subs) {
      const res = await sender.send({ endpoint: sub.endpoint, keys: sub.keys }, { id: n.id, title: n.title, body: n.body, url: n.deepLink });
      if (res === "gone") await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
      if (res === "sent") delivered = true;
    }
    if (delivered) {
      await db.update(notifications).set({ pushedAt: now }).where(eq(notifications.id, n.id));
      sent++;
    }
  }
  return { sent };
}

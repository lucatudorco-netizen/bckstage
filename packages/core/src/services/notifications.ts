import { and, desc, eq, lte } from "drizzle-orm";
import type { Notification, NotificationSettings } from "../contracts";
import { db } from "../db/client";
import { notifications, notificationSettings, pushSubscriptions } from "../db/schema";
import { notFound } from "./errors";
import { toNotification } from "./mappers";

export async function listNotifications(artistId: string): Promise<Notification[]> {
  const rows = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.artistId, artistId), lte(notifications.dueAt, new Date())))
    .orderBy(desc(notifications.dueAt))
    .limit(30);
  return rows.map(toNotification);
}

export async function markRead(artistId: string, id: string) {
  const res = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.artistId, artistId)))
    .returning({ id: notifications.id });
  if (!res.length) throw notFound("notification");
  return { ok: true as const };
}

export async function getNotificationSettings(artistId: string): Promise<NotificationSettings> {
  const [row] = await db.select().from(notificationSettings).where(eq(notificationSettings.artistId, artistId));
  return {
    disabledTypes: row?.disabledTypes ?? [],
    quietHours: { start: row?.quietStart ?? "22:00", end: row?.quietEnd ?? "09:00" },
  };
}

export async function updateNotificationSettings(artistId: string, patch: Partial<NotificationSettings>) {
  const current = await getNotificationSettings(artistId);
  const next = { ...current, ...patch, quietHours: { ...current.quietHours, ...patch.quietHours } };
  await db
    .insert(notificationSettings)
    .values({ artistId, disabledTypes: next.disabledTypes, quietStart: next.quietHours.start, quietEnd: next.quietHours.end })
    .onConflictDoUpdate({
      target: notificationSettings.artistId,
      set: { disabledTypes: next.disabledTypes, quietStart: next.quietHours.start, quietEnd: next.quietHours.end },
    });
  return next;
}

export async function subscribePush(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  await db
    .insert(pushSubscriptions)
    .values({ userId, endpoint: sub.endpoint, keys: sub.keys })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId, keys: sub.keys } });
  return { ok: true as const };
}

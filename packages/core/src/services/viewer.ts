import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import { artists, member, organization, user } from "../db/schema";
import { ServiceError } from "./errors";

/** Who is calling, resolved once per request by the API's auth middleware. */
export type Viewer = {
  userId: string;
  name: string;
  email: string;
  artistId: string | null;
  /** Organization where the user is owner/admin (label routes). */
  adminOrgId: string | null;
  isDemo: boolean;
};

export async function resolveViewer(userId: string): Promise<Viewer | null> {
  const [u] = await db.select().from(user).where(eq(user.id, userId));
  if (!u) return null;
  const [artist] = await db.select({ id: artists.id, isDemo: artists.isDemo }).from(artists).where(eq(artists.userId, userId));
  const [admin] = await db
    .select({ orgId: member.organizationId })
    .from(member)
    .where(and(eq(member.userId, userId), inArray(member.role, ["owner", "admin"])));
  return {
    userId,
    name: u.name,
    email: u.email,
    artistId: artist?.id ?? null,
    adminOrgId: admin?.orgId ?? null,
    isDemo: artist?.isDemo ?? userId.startsWith("demo-user-"),
  };
}

export function requireArtist(viewer: Viewer | null): string {
  if (!viewer) throw new ServiceError(401, "unauthorized", "Intră în cont mai întâi.");
  if (!viewer.artistId) throw new ServiceError(403, "no_artist", "Contul ăsta nu are încă un profil de artist.");
  return viewer.artistId;
}

export function requireLabelAdmin(viewer: Viewer | null): string {
  if (!viewer) throw new ServiceError(401, "unauthorized", "Intră în cont mai întâi.");
  if (!viewer.adminOrgId) throw new ServiceError(403, "forbidden", "Doar adminii casei de discuri văd asta.");
  return viewer.adminOrgId;
}

export async function orgExists(orgId: string) {
  const [o] = await db.select({ id: organization.id }).from(organization).where(eq(organization.id, orgId));
  return Boolean(o);
}

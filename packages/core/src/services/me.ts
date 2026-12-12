import { count, eq } from "drizzle-orm";
import type { Me, OrgSummary } from "../contracts";
import { db } from "../db/client";
import { artists, organization } from "../db/schema";
import { getArtist, latestPersona } from "./artist";
import { notFound } from "./errors";
import { toArtistSummary } from "./mappers";
import type { Viewer } from "./viewer";

export async function orgSummary(orgId: string): Promise<OrgSummary> {
  const [o] = await db.select().from(organization).where(eq(organization.id, orgId));
  if (!o) throw notFound("label");
  const [used] = await db.select({ n: count() }).from(artists).where(eq(artists.orgId, orgId));
  return { id: o.id, name: o.name, seats: o.seats ?? 100, used: used?.n ?? 0 };
}

export async function getMe(viewer: Viewer | null): Promise<Me> {
  if (!viewer) return { user: null, role: null, artist: null, org: null, isDemo: false, onboarded: false };
  const artist = viewer.artistId ? await getArtist(viewer.artistId) : null;
  const persona = viewer.artistId ? await latestPersona(viewer.artistId) : null;
  const orgId = viewer.adminOrgId ?? artist?.orgId ?? null;
  return {
    user: { id: viewer.userId, name: viewer.name, email: viewer.email },
    role: viewer.adminOrgId ? "label_admin" : "artist",
    artist: artist ? toArtistSummary(artist) : null,
    org: orgId ? await orgSummary(orgId) : null,
    isDemo: viewer.isDemo,
    onboarded: viewer.adminOrgId ? true : Boolean(persona),
  };
}

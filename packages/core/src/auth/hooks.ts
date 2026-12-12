import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { artists } from "../db/schema";

export async function createArtistForUser(user: { id: string; name: string }) {
  const [existing] = await db.select({ id: artists.id }).from(artists).where(eq(artists.userId, user.id));
  if (existing) return existing.id;
  const [row] = await db.insert(artists).values({ userId: user.id, name: user.name || "Artist nou", genre: "" }).returning({ id: artists.id });
  return row!.id;
}

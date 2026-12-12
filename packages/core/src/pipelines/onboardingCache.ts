/**
 * Instant onboarding (jury-proof): when another real (non-demo) artist with the
 * same handle set was read in the last 24 h, persona.build copies that data
 * instead of scraping and running two long agent calls again.
 *
 * Posts, metric snapshots and Spotify tracks keep their ORIGINAL source and
 * captured_at: it is the same public data, read today, so every number stays
 * honest. The persona is the same artist's rider.
 */
import { and, desc, eq, gte, max, ne } from "drizzle-orm";
import { db } from "../db/client";
import { artists, metricSnapshots, personas, posts, spotifyTracks } from "../db/schema";
import { handleSetKey } from "../rules/handleKey";

const CACHE_HOURS = Number(process.env.ONBOARDING_CACHE_HOURS || 24);

/** The freshest real artist with the same handle set, read in the last CACHE_HOURS, with posts and a rider. */
export async function findCacheDonor(artistId: string): Promise<string | null> {
  const [me] = await db.select().from(artists).where(eq(artists.id, artistId));
  if (!me || me.isDemo || me.demoKey) return null;
  const key = handleSetKey({ handles: me.handles, spotifyArtistId: me.spotifyArtistId });
  if (!key) return null;
  const others = await db
    .select({ id: artists.id, handles: artists.handles, spotifyArtistId: artists.spotifyArtistId })
    .from(artists)
    .where(and(ne(artists.id, artistId), eq(artists.isDemo, false)));
  const since = new Date(Date.now() - CACHE_HOURS * 3600_000);
  let best: { id: string; at: Date } | null = null;
  for (const o of others) {
    if (handleSetKey({ handles: o.handles, spotifyArtistId: o.spotifyArtistId }) !== key) continue;
    const [[p], [persona]] = await Promise.all([
      db.select({ at: max(posts.capturedAt) }).from(posts).where(eq(posts.artistId, o.id)),
      db.select({ at: personas.createdAt }).from(personas).where(eq(personas.artistId, o.id)).orderBy(desc(personas.version)).limit(1),
    ]);
    if (!p?.at || !persona) continue;
    const at = p.at > persona.at ? p.at : persona.at;
    if (at < since) continue;
    if (!best || at > best.at) best = { id: o.id, at };
  }
  return best?.id ?? null;
}

/** Copies the donor's posts, metric snapshots, Spotify tracks and profile basics. Returns counts. */
export async function cloneArtistData(fromId: string, toId: string) {
  const [from] = await db.select().from(artists).where(eq(artists.id, fromId));
  const [to] = await db.select().from(artists).where(eq(artists.id, toId));
  if (!from || !to) throw new Error("clone: artist missing");

  const postRows = await db.select().from(posts).where(eq(posts.artistId, fromId));
  if (postRows.length) {
    await db
      .insert(posts)
      .values(postRows.map(({ id: _id, artistId: _a, ...p }) => ({ ...p, artistId: toId })))
      .onConflictDoNothing();
  }
  // Old post id → new post id (same platform + external id), to rewrite refs in the rider.
  const newRows = await db.select({ id: posts.id, platform: posts.platform, externalId: posts.externalId }).from(posts).where(eq(posts.artistId, toId));
  const byKey = new Map(newRows.map((r) => [`${r.platform}|${r.externalId}`, r.id]));
  const idMap = new Map<string, string>([[fromId, toId]]);
  for (const p of postRows) {
    const n = byKey.get(`${p.platform}|${p.externalId}`);
    if (n) idMap.set(p.id, n);
  }
  const since = new Date(Date.now() - 120 * 86400_000);
  const metricRows = await db
    .select()
    .from(metricSnapshots)
    .where(and(eq(metricSnapshots.artistId, fromId), gte(metricSnapshots.capturedAt, since)));
  for (let i = 0; i < metricRows.length; i += 500) {
    const chunk = metricRows.slice(i, i + 500).map(({ id: _id, artistId: _a, day: _d, ...m }) => ({ ...m, artistId: toId }));
    if (chunk.length) await db.insert(metricSnapshots).values(chunk).onConflictDoNothing();
  }
  const trackRows = await db.select().from(spotifyTracks).where(eq(spotifyTracks.artistId, fromId));
  if (trackRows.length) {
    await db
      .insert(spotifyTracks)
      .values(trackRows.map(({ id: _id, artistId: _a, ...t }) => ({ ...t, artistId: toId })))
      .onConflictDoNothing();
  }
  // The name stays the new account's own; fill only what the new account doesn't have yet.
  await db
    .update(artists)
    .set({
      genre: to.genre || from.genre,
      city: to.city ?? from.city,
      country: to.country ?? from.country,
      avatarUrl: to.avatarUrl ?? from.avatarUrl,
      spotifyArtistId: to.spotifyArtistId ?? from.spotifyArtistId,
    })
    .where(eq(artists.id, toId));
  return { posts: postRows.length, metrics: metricRows.length, tracks: trackRows.length, idMap };
}

/** The donor's latest rider, copied as the new artist's next version (post and artist ids in refs rewritten). */
export async function cloneLatestPersona(fromId: string, toId: string, idMap: Map<string, string>) {
  const [src] = await db.select().from(personas).where(eq(personas.artistId, fromId)).orderBy(desc(personas.version)).limit(1);
  if (!src) return null;
  const [cur] = await db.select({ v: personas.version }).from(personas).where(eq(personas.artistId, toId)).orderBy(desc(personas.version)).limit(1);
  const version = (cur?.v ?? 0) + 1;
  // UUIDs are unique strings: a plain replace rewrites every ref (post ids, "<artistId>:format:…" metric ids).
  let json = JSON.stringify({ sheet: src.sheet, dataGaps: src.dataGaps });
  for (const [a, b] of idMap) json = json.split(a).join(b);
  const { sheet, dataGaps } = JSON.parse(json) as { sheet: typeof src.sheet; dataGaps: typeof src.dataGaps };
  await db.insert(personas).values({ artistId: toId, version, sheet, dataGaps });
  return { version, sheet };
}

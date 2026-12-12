import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { AccountsRequest, OnboardingAnswers, PersonaSheet, Profile, ProfilePatch, PublishPlatform } from "../contracts";
import type { z } from "zod";
import { config, isLive } from "../config";
import { getPostingProvider } from "../integrations";
import { db } from "../db/client";
import { artists, jobs, personas, posts, preferences, socialAccounts } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { getArtist, latestPersona } from "./artist";
import { conflict } from "./errors";
import { startJob } from "./jobs";
import { toArtistSummary, toSocialAccount } from "./mappers";

/** A new account has everything missing: say so instead of "nothing missing". */
function gapsBeforeRider(hasAccounts: boolean): Profile["dataGaps"] {
  const gaps: Profile["dataGaps"] = [];
  if (!hasAccounts) gaps.push({ what: "Your social accounts", impact: "We can't read what you post yet", fix: "Connect TikTok, Instagram or YouTube" });
  gaps.push({ what: "Your rider", impact: "We haven't read your posts yet, so we can't plan for you", fix: "Finish onboarding and we'll write it from your posts" });
  return gaps;
}

export async function getProfile(artistId: string): Promise<Profile> {
  const [artist, persona, prefs, accounts] = await Promise.all([
    getArtist(artistId),
    latestPersona(artistId),
    db.select().from(preferences).where(eq(preferences.artistId, artistId)).orderBy(desc(preferences.createdAt)),
    db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId)),
  ]);
  return {
    artist: toArtistSummary(artist),
    persona: persona?.sheet ?? null,
    personaVersion: persona?.version ?? null,
    dataGaps: persona?.dataGaps ?? gapsBeforeRider(accounts.length > 0),
    preferences: prefs.map((p) => ({ id: p.id, kind: p.kind, value: p.value, learnedFrom: p.learnedFrom, createdAt: p.createdAt.toISOString() })),
    accounts: accounts.map(toSocialAccount),
  };
}

/** The artist edits the rider: saved as a new persona version (history kept). */
export async function patchProfile(artistId: string, patch: ProfilePatch): Promise<Profile> {
  const current = await latestPersona(artistId);
  if (!current) throw conflict("no_persona", "Your rider isn't ready yet. Finish the analysis first.");
  const sheet: PersonaSheet = { ...current.sheet, ...patch.persona };
  await db.insert(personas).values({ artistId, version: current.version + 1, sheet, dataGaps: sheet.dataGaps });
  return getProfile(artistId);
}

/** Zernio connect link (B6). In demo mode it just comes back to our own connect screen. */
/** Where the artist goes to connect a platform (Zernio OAuth, or the demo page). */
export async function connectUrl(artistId: string, platform: PublishPlatform) {
  const artist = await getArtist(artistId);
  const provider = getPostingProvider();
  const profileId = await ensureProviderProfile(artistId, artist.name, artist.providerProfileId);
  const redirect = `${config.appUrl}/onboarding/connect?connected=${platform}`;
  const url = await provider.connectUrl(profileId, platform, redirect);
  // Demo provider: remember which platform went through the connect link, so sync marks only that one.
  if (!isLive("zernio")) {
    await db
      .insert(socialAccounts)
      .values({ artistId, platform, handle: artist.handles[platform] ?? null, connection: "provider", status: "pending" })
      .onConflictDoUpdate({ target: [socialAccounts.artistId, socialAccounts.platform], set: { connection: "provider", status: "pending" } });
  }
  return { url };
}

async function ensureProviderProfile(artistId: string, name: string, current: string | null) {
  const profileId = await getPostingProvider().ensureProfile({ artistId, name, providerProfileId: current });
  if (profileId !== current) await db.update(artists).set({ providerProfileId: profileId }).where(eq(artists.id, artistId));
  return profileId;
}

const cleanHandle = (h: string | null | undefined) => h?.trim().replace(/^@/, "") || null;

/**
 * After the OAuth redirect: read connected accounts from the provider into social_accounts.
 *
 * A provider connection is the account we PUBLISH to. It never replaces a read handle
 * the artist already gave us (e.g. the demo publishes to our own test account while the
 * artist's real public handle keeps being scraped). The connected username goes to
 * `publish_handle`; `handle` and `artists.handles` only take it when there was no read
 * handle for that platform yet.
 */
export async function syncAccounts(artistId: string) {
  const artist = await getArtist(artistId);
  const profileId = await ensureProviderProfile(artistId, artist.name, artist.providerProfileId);
  const connected = await getPostingProvider().listAccounts(profileId);
  const existing = await db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId));
  const handles = { ...artist.handles };
  for (const acc of connected) {
    const username = cleanHandle(acc.username);
    const row = existing.find((r) => r.platform === acc.platform);
    const readHandle = cleanHandle(handles[acc.platform]) ?? cleanHandle(row?.handle);
    const handle = readHandle ?? username;
    if (handle && !handles[acc.platform]) handles[acc.platform] = handle;
    const status = acc.active ? ("connected" as const) : ("error" as const);
    await db
      .insert(socialAccounts)
      .values({ artistId, platform: acc.platform, handle, publishHandle: username, connection: "provider", providerAccountId: acc.accountId, status })
      .onConflictDoUpdate({
        target: [socialAccounts.artistId, socialAccounts.platform],
        set: { handle, publishHandle: username, connection: "provider", providerAccountId: acc.accountId, status },
      });
  }
  await db.update(artists).set({ handles }).where(eq(artists.id, artistId));
  const rows = await db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId));
  return rows.map(toSocialAccount);
}

export async function saveAccounts(artistId: string, body: z.infer<typeof AccountsRequest>) {
  const artist = await getArtist(artistId);
  const handles = { ...artist.handles };
  for (const acc of body.accounts) {
    if (acc.handle) handles[acc.platform] = acc.handle.replace(/^@/, "");
    await db
      .insert(socialAccounts)
      .values({
        artistId,
        platform: acc.platform,
        handle: acc.handle,
        connection: acc.connection,
        status: acc.connection === "provider" ? "pending" : "connected",
      })
      .onConflictDoUpdate({
        target: [socialAccounts.artistId, socialAccounts.platform],
        // Editing the read handle keeps a provider connection (we still publish through it).
        set: {
          handle: acc.handle,
          connection: sql`case when ${socialAccounts.providerAccountId} is not null then 'provider' else excluded.connection end`,
        },
      });
  }
  const spotifyId = body.spotifyArtistUrl?.match(/artist\/([A-Za-z0-9]+)/)?.[1] ?? artist.spotifyArtistId;
  await db.update(artists).set({ handles, spotifyArtistId: spotifyId }).where(eq(artists.id, artistId));
  const rows = await db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId));
  return rows.map(toSocialAccount);
}

export async function startAnalysis(artistId: string) {
  const postRows = await db.select({ id: posts.id }).from(posts).where(eq(posts.artistId, artistId));
  const jobId = await startJob({
    type: "persona.build",
    steps: stepsFor("persona.build", { postCount: postRows.length || undefined }),
    artistId,
  });
  return { jobId };
}

/**
 * Saves the onboarding answers. If the rider already exists and no analysis is
 * running, Agent 2 re-finalizes it with the answers (persona.build, mode finalize).
 */
export async function saveAnswers(artistId: string, answers: OnboardingAnswers) {
  await db.update(artists).set({ onboardingAnswers: answers }).where(eq(artists.id, artistId));
  const persona = await latestPersona(artistId);
  const [running] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(eq(jobs.artistId, artistId), eq(jobs.type, "persona.build"), inArray(jobs.status, ["queued", "running"])))
    .limit(1);
  if (running) return { ok: true as const, jobId: running.id };
  if (persona) {
    const jobId = await startJob({ type: "persona.build", steps: stepsFor("persona.build"), input: { mode: "finalize" }, artistId });
    return { ok: true as const, jobId };
  }
  return { ok: true as const };
}

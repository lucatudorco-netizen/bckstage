import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { PublishPlatform as PublishPlatformSchema, type AccountsRequest, type OnboardingAnswers, type PersonaSheet, type Platform, type Profile, type ProfilePatch, type PublishPlatform } from "../contracts";
import type { z } from "zod";
import { config, isLive } from "../config";
import { getPostingProvider } from "../integrations";
import { db } from "../db/client";
import { artists, jobs, personas, posts, preferences, socialAccounts } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { getArtist, latestPersona } from "./artist";
import { analysisMode } from "../pipelines/personaBuild";
import { mergeNeverDo } from "../agents/shared";
import { conflict } from "./errors";
import { startJob } from "./jobs";
import { toArtistSummary, toSocialAccount } from "./mappers";

function gapsBeforeRider(hasAccounts: boolean): Profile["dataGaps"] {
  const gaps: Profile["dataGaps"] = [];
  if (!hasAccounts) gaps.push({ what: "Conturile tale", impact: "Încă nu putem citi ce postezi", fix: "Conectează TikTok, Instagram sau YouTube" });
  gaps.push({ what: "Profilul tău de artist", impact: "Încă nu ți-am citit postările, deci nu putem face planul", fix: "Termină pașii de început și îl scriem din postările tale" });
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

export async function patchProfile(artistId: string, patch: ProfilePatch): Promise<Profile> {
  const current = await latestPersona(artistId);
  if (!current) throw conflict("no_persona", "Profilul tău de artist nu e gata. Termină întâi analiza.");
  const sheet: PersonaSheet = { ...current.sheet, ...patch.persona };
  await db.insert(personas).values({ artistId, version: current.version + 1, sheet, dataGaps: sheet.dataGaps });
  return getProfile(artistId);
}

export async function connectUrl(artistId: string, platform: PublishPlatform) {
  const artist = await getArtist(artistId);
  const provider = getPostingProvider();
  const profileId = await ensureProviderProfile(artistId, artist.name, artist.providerProfileId);
  const onboarded = Boolean(await latestPersona(artistId));
  const redirect = `${config.appUrl}${onboarded ? "/profile" : "/onboarding/connect"}?connected=${platform}`;
  const url = await provider.connectUrl(profileId, platform, redirect);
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
  const listed = new Set(connected.map((a) => a.platform as string));
  for (const row of existing) {
    if (row.connection !== "provider" || listed.has(row.platform) || !(PublishPlatformSchema.options as readonly string[]).includes(row.platform)) continue;
    if (row.providerAccountId && row.status === "connected") {
      await db.update(socialAccounts).set({ status: "error" }).where(eq(socialAccounts.id, row.id));
    } else if (!row.providerAccountId && row.status === "pending" && row.handle) {
      await db.update(socialAccounts).set({ connection: "manual", status: "connected" }).where(eq(socialAccounts.id, row.id));
    }
  }
  await db.update(artists).set({ handles }).where(eq(artists.id, artistId));
  await startDataRefresh(artistId);
  const rows = await db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId));
  return rows.map(toSocialAccount);
}

export async function startDataRefresh(artistId: string) {
  const persona = await latestPersona(artistId);
  if (!persona) return null; // still onboarding: the analysis reads everything
  const [running] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(eq(jobs.artistId, artistId), inArray(jobs.type, ["scrape.artist", "persona.build"]), inArray(jobs.status, ["queued", "running"])))
    .limit(1);
  if (running) return running.id;
  return startJob({ type: "scrape.artist", steps: stepsFor("scrape.artist"), input: { artistId }, artistId });
}

export async function deleteAccount(artistId: string, platform: Platform) {
  const artist = await getArtist(artistId);
  await db.delete(socialAccounts).where(and(eq(socialAccounts.artistId, artistId), eq(socialAccounts.platform, platform)));
  const handles = { ...artist.handles };
  delete handles[platform];
  await db
    .update(artists)
    .set({ handles, ...(platform === "spotify" ? { spotifyArtistId: null } : {}) })
    .where(eq(artists.id, artistId));
  await startDataRefresh(artistId);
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
        set: {
          handle: acc.handle,
          connection: sql`case when ${socialAccounts.providerAccountId} is not null then 'provider' else excluded.connection end`,
          status: sql`case when ${socialAccounts.providerAccountId} is not null then ${socialAccounts.status} else excluded.status end`,
        },
      });
  }
  const spotifyHandle = body.accounts.find((a) => a.platform === "spotify")?.handle;
  const spotifyId =
    body.spotifyArtistUrl?.match(/artist[/:]([A-Za-z0-9]+)/)?.[1] ?? spotifyHandle?.match(/artist[/:]([A-Za-z0-9]+)/)?.[1] ?? artist.spotifyArtistId;
  await db.update(artists).set({ handles, spotifyArtistId: spotifyId }).where(eq(artists.id, artistId));
  await startDataRefresh(artistId);
  const rows = await db.select().from(socialAccounts).where(eq(socialAccounts.artistId, artistId));
  return rows.map(toSocialAccount);
}

export async function startAnalysis(artistId: string) {
  const [running] = await db
    .select({ id: jobs.id, input: jobs.input })
    .from(jobs)
    .where(and(eq(jobs.artistId, artistId), eq(jobs.type, "persona.build"), inArray(jobs.status, ["queued", "running"])))
    .orderBy(desc(jobs.createdAt))
    .limit(1);
  if (running && (running.input as { mode?: string }).mode !== "finalize") return { jobId: running.id };
  const persona = await latestPersona(artistId);
  const { mode, fromArtistId } = await analysisMode(artistId, Boolean(persona));
  const postRows = await db.select({ id: posts.id }).from(posts).where(eq(posts.artistId, artistId));
  const jobId = await startJob({
    type: "persona.build",
    steps: stepsFor("persona.build", { postCount: postRows.length || undefined }),
    input: { mode, ...(fromArtistId ? { fromArtistId } : {}) },
    artistId,
  });
  return { jobId };
}

async function riderWasCopied(artistId: string, version: number) {
  const [last] = await db
    .select({ input: jobs.input, result: jobs.result })
    .from(jobs)
    .where(and(eq(jobs.artistId, artistId), eq(jobs.type, "persona.build"), eq(jobs.status, "done")))
    .orderBy(desc(jobs.createdAt))
    .limit(1);
  const r = (last?.result ?? {}) as { cached?: boolean; personaVersion?: number };
  return Boolean(r.cached && r.personaVersion === version);
}

export async function saveAnswers(artistId: string, answers: OnboardingAnswers) {
  await db.update(artists).set({ onboardingAnswers: answers }).where(eq(artists.id, artistId));
  const persona = await latestPersona(artistId);
  const [running] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(eq(jobs.artistId, artistId), eq(jobs.type, "persona.build"), inArray(jobs.status, ["queued", "running"])))
    .limit(1);
  if (running) return { ok: true as const, jobId: running.id };
  if (persona && (await riderWasCopied(artistId, persona.version))) {
    const sheet = mergeNeverDo(persona.sheet, answers.neverDo);
    await db.insert(personas).values({ artistId, version: persona.version + 1, sheet, dataGaps: sheet.dataGaps });
    return { ok: true as const };
  }
  if (persona) {
    const jobId = await startJob({ type: "persona.build", steps: stepsFor("persona.build"), input: { mode: "finalize" }, artistId });
    return { ok: true as const, jobId };
  }
  return { ok: true as const };
}

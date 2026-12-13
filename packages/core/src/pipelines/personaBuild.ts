import { eq } from "drizzle-orm";
import { agents } from "../agents";
import { mergeNeverDo } from "../agents/shared";
import { db } from "../db/client";
import { artists, personas } from "../db/schema";
import { getPostingProvider } from "../integrations";
import { JobFailure, pause, type JobRun } from "../jobs/run";
import { stepsFor } from "../jobs/definitions";
import { startJob } from "../services/jobs";
import { startArchiveImport } from "../services/archive";
import { cloneArtistData, cloneLatestPersona, findCacheDonor } from "./onboardingCache";
import { buildArtistStats } from "./artistStats";
import { latestPersonaRow, requireArtistRow } from "./common";
import { ingestArtist } from "./ingest";
import { times } from "../agents/refs";
import { buildVideoCards } from "./videoCards";

/** Posts per platform read on a full analysis: enough history to see what the artist really does. */
const FULL_HISTORY = Number(process.env.FULL_HISTORY_POSTS || 90);

export async function personaBuild(job: JobRun) {
  const artistId = job.row.artistId!;
  const { mode, fromArtistId } = job.input<{ mode?: "full" | "finalize" | "clone" | "refresh"; fromArtistId?: string }>();
  const artist = await requireArtistRow(artistId);
  const ctx = { artistId };

  if (mode === "finalize") {
    const current = await latestPersonaRow(artistId);
    if (!current) throw new JobFailure("no_persona", "Profilul tău de artist nu e gata încă.");
    for (const k of ["connect", "read", "stats"]) await job.skip(k);
    const stats = await job.step("stats", () => buildArtistStats(artistId));
    const sheet = await job.step("persona", () =>
      agents.finalizePersona(ctx, { draft: current.sheet, answers: artist.onboardingAnswers ?? null, stats: stats! }),
    );
    await db.insert(personas).values({ artistId, version: current.version + 1, sheet: sheet!, dataGaps: sheet!.dataGaps });
    await job.done({ personaVersion: current.version + 1 });
    return;
  }

  if (mode === "clone" && fromArtistId) {
    const donor = (await findCacheDonor(artistId)) === fromArtistId ? fromArtistId : null;
    if (donor) {
      await job.step("connect", () => pause(900));
      const copied = await job.step("read", async () => {
        const c = await cloneArtistData(donor, artistId);
        await pause(900);
        return c;
      });
      const stats = await job.step("stats", async () => {
        const s = await buildArtistStats(artistId);
        await pause(700);
        return s;
      });
      await job.setLabel("persona", stats?.posts.length ? `Scriu profilul tău din ${stats.posts.length} postări` : "Scriu profilul tău de artist");
      const cloned = await job.step("persona", async () => {
        let p = await cloneLatestPersona(donor, artistId, copied!.idMap);
        const fresh = await requireArtistRow(artistId);
        if (p && fresh.onboardingAnswers?.neverDo) {
          const sheet = mergeNeverDo(p.sheet, fresh.onboardingAnswers.neverDo);
          await db.insert(personas).values({ artistId, version: p.version + 1, sheet, dataGaps: sheet.dataGaps });
          p = { version: p.version + 1, sheet };
        }
        await pause(1000);
        return p;
      });
      if (cloned) {
        await job.step("check", () => pause(700));
        await job.done({ personaVersion: cloned.version, posts: stats?.posts.length ?? 0, cached: true });
        await afterAnalysis(artistId);
        return;
      }
    }
  }

  if (mode === "refresh") {
    const current = await latestPersonaRow(artistId);
    if (current && current.sheet.contentPillars.length > 0) {
      await job.step("connect", async () => undefined);
      const ingest = await job.step("read", () => ingestArtist(artistId, { limit: 30 }));
      await job.step("stats", () => buildArtistStats(artistId));
      await job.setLabel("persona", "Păstrez profilul tău cum e");
      await job.step("persona", async () => undefined);
      await job.step("check", async () => undefined);
      await job.done({ personaVersion: current.version, posts: ingest?.postCount ?? 0, refreshed: true });
      await afterAnalysis(artistId);
      return;
    }
  }

  await job.step("connect", async () => {
    if (artist.providerProfileId) return;
    const profileId = await getPostingProvider().ensureProfile({ artistId, name: artist.name, providerProfileId: null });
    await db.update(artists).set({ providerProfileId: profileId }).where(eq(artists.id, artistId));
  });

  const ingest = await job.step("read", async () => {
    const r = await ingestArtist(artistId, { limit: FULL_HISTORY });
    const cards = await buildVideoCards(artistId).catch((err: unknown) => {
      console.warn(`[persona.build] video cards for ${artistId}: ${(err as Error).message}`);
      return null;
    });
    if (cards) console.log(`[persona.build] ${artistId}: ${cards.made} video cards, ${cards.failed} failed`);
    return r;
  });
  const stats = await job.step("stats", () => buildArtistStats(artistId));
  if (!stats) throw new JobFailure("no_stats", "N-am putut citi cifrele tale.");
  await job.setLabel("persona", stats.posts.length ? `Scriu profilul tău din ${stats.posts.length} postări` : "Scriu profilul tău de artist");
  if (ingest && ingest.postCount === 0 && stats.posts.length === 0) {
    console.warn(`[persona.build] ${artistId}: no posts found; the rider will say what's missing`);
  }

  const sheet = await job.step("persona", async () => {
    const draft = await agents.draftPersona(ctx, { stats });
    const fresh = await requireArtistRow(artistId);
    return agents.finalizePersona(ctx, { draft, answers: fresh.onboardingAnswers ?? null, stats });
  });

  const final = await job.step("check", async () => {
    const postIds = new Set(stats.posts.map((p) => p.id));
    const s = sheet!;
    return {
      ...s,
      contentPillars: s.contentPillars.map((p) => ({ ...p, evidence: p.evidence.filter((e) => e.type !== "post" || postIds.has(e.id)) })),
      topPosts: withBiggestOutlier(s.topPosts.filter((t) => postIds.has(t.postId)), stats),
    };
  });
  const current = await latestPersonaRow(artistId);
  const version = (current?.version ?? 0) + 1;
  await db.insert(personas).values({ artistId, version, sheet: final!, dataGaps: final!.dataGaps });
  await job.done({ personaVersion: version, posts: stats.posts.length });
  await afterAnalysis(artistId);
}

/** The single biggest outlier is always among the top posts: it is usually the artist's strongest lever. */
function withBiggestOutlier(top: { postId: string; why: string }[], stats: Awaited<ReturnType<typeof buildArtistStats>>) {
  const best = [...stats.posts].filter((p) => p.multiple != null).sort((a, b) => b.multiple! - a.multiple!)[0];
  if (!best || top.some((t) => t.postId === best.id)) return top;
  const what = best.videoCard?.whatHappens ?? best.caption.slice(0, 120);
  const views = best.views != null ? `${best.views.toLocaleString("ro-RO")} vizualizări` : "vizualizări necunoscute";
  return [{ postId: best.id, why: `${what} ${views} (${times(best.multiple!)}).` }, ...top].slice(0, 3);
}

async function afterAnalysis(artistId: string) {
  try {
    const artist = await requireArtistRow(artistId);
    await startJob({ type: "analytics.daily", steps: stepsFor("analytics.daily"), input: { artistId, insightsOnly: true }, artistId });
    if (!artist.demoKey && !artist.isDemo) await startArchiveImport(artistId);
  } catch (err) {
    console.warn(`[persona.build] follow-up jobs for ${artistId}: ${(err as Error).message}`);
  }
}

export async function analysisMode(artistId: string, hasPersona: boolean): Promise<{ mode: "full" | "clone" | "refresh"; fromArtistId?: string }> {
  if (hasPersona) return { mode: "refresh" };
  const donor = await findCacheDonor(artistId);
  return donor ? { mode: "clone", fromArtistId: donor } : { mode: "full" };
}

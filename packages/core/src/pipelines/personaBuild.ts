/**
 * persona.build (onboarding → Analyzing screen):
 * connect → read (ingest) → stats → persona (Agent 1 draft + Agent 2 final) → check.
 * input.mode = "finalize" re-runs only Agent 2 after the artist answers the questions.
 */
import { eq } from "drizzle-orm";
import { agents } from "../agents";
import { db } from "../db/client";
import { artists, personas } from "../db/schema";
import { getPostingProvider } from "../integrations";
import { JobFailure, type JobRun } from "../jobs/run";
import { buildArtistStats } from "./artistStats";
import { latestPersonaRow, requireArtistRow } from "./common";
import { ingestArtist } from "./ingest";

export async function personaBuild(job: JobRun) {
  const artistId = job.row.artistId!;
  const { mode } = job.input<{ mode?: "full" | "finalize" }>();
  const artist = await requireArtistRow(artistId);
  const ctx = { artistId };

  if (mode === "finalize") {
    const current = await latestPersonaRow(artistId);
    if (!current) throw new JobFailure("no_persona", "Your rider isn't ready yet.");
    for (const k of ["connect", "read", "stats"]) await job.skip(k);
    const stats = await job.step("stats", () => buildArtistStats(artistId));
    const sheet = await job.step("persona", () =>
      agents.finalizePersona(ctx, { draft: current.sheet, answers: artist.onboardingAnswers ?? null, stats: stats! }),
    );
    await db.insert(personas).values({ artistId, version: current.version + 1, sheet: sheet!, dataGaps: sheet!.dataGaps });
    await job.done({ personaVersion: current.version + 1 });
    return;
  }

  await job.step("connect", async () => {
    if (artist.providerProfileId) return;
    const profileId = await getPostingProvider().ensureProfile({ artistId, name: artist.name, providerProfileId: null });
    await db.update(artists).set({ providerProfileId: profileId }).where(eq(artists.id, artistId));
  });

  const ingest = await job.step("read", () => ingestArtist(artistId, { limit: 30 }));
  const stats = await job.step("stats", () => buildArtistStats(artistId));
  if (!stats) throw new JobFailure("no_stats", "We couldn't read your numbers.");
  await job.setLabel("persona", stats.posts.length ? `Writing your rider from ${stats.posts.length} posts` : "Writing your rider");
  if (ingest && ingest.postCount === 0 && stats.posts.length === 0) {
    console.warn(`[persona.build] ${artistId}: no posts found; the rider will say what's missing`);
  }

  const sheet = await job.step("persona", async () => {
    const draft = await agents.draftPersona(ctx, { stats });
    // Answers may arrive while the analysis runs: read the latest ones right before finalizing.
    const fresh = await requireArtistRow(artistId);
    return agents.finalizePersona(ctx, { draft, answers: fresh.onboardingAnswers ?? null, stats });
  });

  // check: every dataRef must point at something we actually have.
  const final = await job.step("check", async () => {
    const postIds = new Set(stats.posts.map((p) => p.id));
    const s = sheet!;
    return {
      ...s,
      contentPillars: s.contentPillars.map((p) => ({ ...p, evidence: p.evidence.filter((e) => e.type !== "post" || postIds.has(e.id)) })),
      topPosts: s.topPosts.filter((t) => postIds.has(t.postId)),
    };
  });
  const current = await latestPersonaRow(artistId);
  const version = (current?.version ?? 0) + 1;
  await db.insert(personas).values({ artistId, version, sheet: final!, dataGaps: final!.dataGaps });
  await job.done({ personaVersion: version, posts: stats.posts.length });
}

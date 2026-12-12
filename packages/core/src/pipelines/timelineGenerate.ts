/**
 * timeline.generate (plan/03): brief (Agent 2) → ideas (Agent 1) → plan
 * (Agent 3) → critic, with up to 2 regeneration rounds for rejected posts.
 * The clarifying questions come with the brief (a few seconds in): the job
 * stops in needs_input right there, and after the answers it resumes with
 * ideas → plan (written once, no more questions) → critic.
 */
import { and, eq, gte, inArray, isNotNull, lte, ne } from "drizzle-orm";
import { agents } from "../agents";
import type { CalendarContext } from "../agents/types";
import type { PlannedPostDraft } from "../contracts";
import { db } from "../db/client";
import { pipelineQuestions, plannedPosts, releases, timelines } from "../db/schema";
import { todayIn } from "../lib/dates";
import { demoId } from "../lib/demo-id";
import { JobFailure, type JobRun } from "../jobs/run";
import { releaseDeadlines } from "../rules/releaseDeadlines";
import { humanDate, humanizeIsoDates, humanizeQuestions } from "../rules/humanQuestions";
import { notify } from "../services/notify";
import { buildArtistStats } from "./artistStats";
import { trendFit } from "../rules/trendFit";
import { draftToRow, latestPersonaRow, preferencesFor, requireArtistRow, trendsFor } from "./common";

const MAX_CRITIC_ROUNDS = 2;

export async function timelineGenerate(job: JobRun) {
  const { timelineId } = job.input<{ timelineId: string }>();
  const [tl] = await db.select().from(timelines).where(eq(timelines.id, timelineId));
  if (!tl) throw new JobFailure("no_timeline", "N-am găsit planul.");
  const artistId = tl.artistId;
  const ctx = { artistId, timelineId };
  const artist = await requireArtistRow(artistId);
  const persona = await latestPersonaRow(artistId);
  if (!persona) throw new JobFailure("no_persona", "Termină întâi profilul de artist, apoi fac planul.");

  await db.update(timelines).set({ status: "generating", jobId: job.id }).where(eq(timelines.id, timelineId));
  const [release] = tl.releaseId ? await db.select().from(releases).where(eq(releases.id, tl.releaseId)) : [];
  const releaseInfo = release ? { title: release.title, date: release.releaseDate } : null;
  const prefs = await preferencesFor(artistId);
  const answered = await db
    .select()
    .from(pipelineQuestions)
    .where(and(eq(pipelineQuestions.timelineId, timelineId), isNotNull(pipelineQuestions.answer)));
  const answers: Record<string, string> = { ...(tl.answers as Record<string, string>) };
  for (const q of answered) answers[q.question] = q.answer!;

  const asked = await db.select({ id: pipelineQuestions.id }).from(pipelineQuestions).where(eq(pipelineQuestions.timelineId, timelineId));
  let questions: { question: string; options: string[] | null }[] = [];

  const brief =
    tl.brief && job.isDone("brief")
      ? tl.brief
      : await job.step(
          "brief",
          async () => {
          const b = await agents.brief(ctx, {
            persona: persona.sheet,
            timeline: { type: tl.type, goal: tl.goal, periodStart: tl.periodStart, periodEnd: tl.periodEnd, postsCount: tl.postsCount, release: releaseInfo },
            answers,
            preferences: prefs,
          });
          const { questions: q, ...stored } = b;
          questions = q ?? [];
          await db.update(timelines).set({ brief: stored }).where(eq(timelines.id, timelineId));
          return stored;
          },
          { force: true },
        );
  if (!brief) throw new JobFailure("no_brief", "N-am putut citi brief-ul planului. Încearcă din nou.");

  // Questions early: ask before any idea or post is written, once per timeline.
  questions = humanizeQuestions(questions, { releaseTitle: releaseInfo?.title });
  if (questions.length && asked.length === 0 && answered.length === 0) {
    await db.insert(pipelineQuestions).values(questions.map((q) => ({ timelineId, question: q.question, options: q.options })));
    await db.update(timelines).set({ status: "needs_input" }).where(eq(timelines.id, timelineId));
    await notify({
      artistId,
      type: "needs_input",
      title: "O întrebare despre plan",
      body: questions[0]!.question,
      deepLink: `/timeline/${timelineId}/generating`,
      dedupeKey: `needs_input:${timelineId}:${job.id}`,
    });
    await job.needsInput({ timelineId, questions: questions.length });
    return;
  }

  const stats = await buildArtistStats(artistId);

  const ideas =
    tl.ideas && job.isDone("ideas")
      ? tl.ideas
      : await job.step(
          "ideas",
          async () => {
          const pool = await agents.ideaPool(ctx, { persona: persona.sheet, brief, stats, trends: (await trendsFor(artist.genre, { real: !artist.isDemo && !artist.demoKey })).filter((t) => trendFit(t, persona.sheet, prefs, artist.genre) !== null), preferences: prefs });
          await db.update(timelines).set({ ideas: pool }).where(eq(timelines.id, timelineId));
          return pool;
          },
          { force: true },
        );
  if (!ideas) throw new JobFailure("no_ideas", "N-am putut strânge idei. Încearcă din nou.");

  // Calendar context: deadlines, key moments and posts already planned in the period.
  const fixed: CalendarContext["fixed"] = releaseInfo
    ? releaseDeadlines(releaseInfo.date, releaseInfo.title)
        .filter((d) => d.date >= tl.periodStart && d.date <= tl.periodEnd)
        .map((d) => ({
          date: d.date,
          kind: "deadline" as const,
          title: d.title,
          ref: { type: "release" as const, id: release!.id, label: `${releaseInfo.title}: lansare ${humanDate(releaseInfo.date)}` },
        }))
    : [];
  const existing = await db
    .select()
    .from(plannedPosts)
    .where(
      and(
        eq(plannedPosts.artistId, artistId),
        gte(plannedPosts.date, tl.periodStart),
        lte(plannedPosts.date, tl.periodEnd),
        ne(plannedPosts.timelineId, timelineId),
        inArray(plannedPosts.status, ["approved", "media_ready", "publishing", "posted"]),
      ),
    );
  for (const e of existing.filter((x) => x.kind === "key_moment")) fixed.push({ date: e.date, kind: "key_moment", title: e.title });
  const calendar: CalendarContext = {
    today: todayIn(artist.timezone),
    fixed,
    taken: existing.filter((x) => x.kind === "content").map((x) => ({ date: x.date, title: x.title })),
  };

  const planned = await job.step("plan", async () => {
    // Questions were asked after the brief: the plan is written once.
    const out = await agents.plan(ctx, { persona: persona.sheet, brief, ideas, calendar, answers, noMoreQuestions: true });
    return out;
  }, { force: true });
  if (!planned) throw new JobFailure("no_plan", "N-am putut așeza postările. Încearcă din nou.");

  // Critic, with regeneration of rejected posts (max 2 rounds).
  const result = await job.step("critic", async () => {
    let posts: PlannedPostDraft[] = planned.posts;
    let verdicts = (await agents.critique(ctx, { persona: persona.sheet, preferences: prefs, posts })).verdicts;
    const rejectedForGood: { post: PlannedPostDraft; reason: string }[] = [];
    for (let round = 1; round <= MAX_CRITIC_ROUNDS; round++) {
      const rejected = verdicts.filter((v) => v.verdict === "reject");
      if (!rejected.length) break;
      for (const v of rejected) if (posts[v.postIndex]) rejectedForGood.push({ post: posts[v.postIndex]!, reason: v.reason });
      if (round === MAX_CRITIC_ROUNDS) {
        posts = posts.filter((_, i) => !rejected.some((v) => v.postIndex === i));
        break;
      }
      const feedback = rejected.filter((v) => posts[v.postIndex]).map((v) => ({ post: posts[v.postIndex]!, reason: v.reason, fix: v.fix }));
      const redo = await agents.plan(ctx, { persona: persona.sheet, brief, ideas, calendar, answers, feedback, noMoreQuestions: true });
      const kept = posts.filter((_, i) => !rejected.some((v) => v.postIndex === i));
      // The planner returns a whole plan again: take only posts that aren't already kept
      // (same slot or same title), so a redo fills the gaps instead of doubling a post.
      const taken = new Set(kept.flatMap((p) => [slotKey(p), titleKey(p)]));
      const replacements: PlannedPostDraft[] = [];
      for (const p of redo.posts) {
        if (replacements.length >= rejected.length) break;
        if (taken.has(slotKey(p)) || taken.has(titleKey(p))) continue;
        taken.add(slotKey(p)).add(titleKey(p));
        replacements.push(p);
      }
      const review = await agents.critique(ctx, { persona: persona.sheet, preferences: prefs, posts: replacements });
      posts = [...kept, ...replacements];
      verdicts = review.verdicts.map((v) => ({ ...v, postIndex: v.postIndex + kept.length }));
    }
    return { approved: uniquePosts(posts), rejected: rejectedForGood };
  }, { force: true });
  if (!result) throw new JobFailure("no_critic", "N-am putut verifica planul. Încearcă din nou.");

  await job.step("ready", async () => {
    // Replace anything this timeline proposed before (a resumed or regenerated run).
    await db
      .delete(plannedPosts)
      .where(and(eq(plannedPosts.timelineId, timelineId), inArray(plannedPosts.status, ["proposed", "pending_artist", "rejected_by_critic"])));
    const base = { artistId, timelineId, fallbackDate: tl.periodStart };
    const rows = [
      ...result.approved.map((d) => ({ ...draftToRow(d, base), status: "pending_artist" as const, criticVerdict: "approve" as const })),
      ...result.rejected.map((r) => ({
        ...draftToRow(r.post, base),
        status: "rejected_by_critic" as const,
        criticVerdict: "reject" as const,
        criticReason: r.reason,
      })),
    ];
    if (rows.length) await db.insert(plannedPosts).values(rows);
    // Release deadlines go on the calendar with the plan (idempotent ids).
    if (releaseInfo && release) {
      const deadlineRows = releaseDeadlines(releaseInfo.date, releaseInfo.title).map((d) => ({
        id: demoId(`deadline/${release.id}/${d.key}`),
        artistId,
        timelineId,
        date: d.date,
        title: d.title,
        kind: "deadline" as const,
        status: "approved" as const,
        dataRefs: [{ type: "release" as const, id: release.id, label: `${release.title}: lansare ${humanDate(release.releaseDate)}` }],
      }));
      await db.insert(plannedPosts).values(deadlineRows).onConflictDoNothing();
    }
  });

  await db.update(timelines).set({ status: "review" }).where(eq(timelines.id, timelineId));
  const cut = result.rejected.length;
  await notify({
    artistId,
    type: "plan_ready",
    title: "Planul tău e gata",
    body: `${result.approved.length === 1 ? "O postare" : `${result.approved.length} postări`}${cut ? `. Am scos ${cut} care nu erau de tine.` : "."}`,
    deepLink: `/timeline/${timelineId}/review`,
    dedupeKey: `plan_ready:${timelineId}:${job.id}`,
  });
  await job.done({ timelineId, posts: result.approved.length, rejected: cut });
}

const slotKey = (p: PlannedPostDraft) => `slot:${p.date}|${p.time}`;
const titleKey = (p: PlannedPostDraft) => `title:${p.title.trim().toLowerCase()}`;

/** Last guard against a doubled post: one post per slot and per title. */
function uniquePosts(posts: PlannedPostDraft[]): PlannedPostDraft[] {
  const seen = new Set<string>();
  return posts.filter((p) => {
    if (seen.has(slotKey(p)) || seen.has(titleKey(p))) return false;
    seen.add(slotKey(p)).add(titleKey(p));
    return true;
  });
}

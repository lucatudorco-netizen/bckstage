import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { CreateTimelineRequest, Timeline } from "../contracts";
import { db } from "../db/client";
import { artists, pipelineQuestions, plannedPosts, releases, timelines } from "../db/schema";
import { stepsFor } from "../jobs/definitions";
import { hydratePlannedPosts } from "./artist";
import { badRequest, conflict, notFound } from "./errors";
import { startJob } from "./jobs";

/** Statuses the Review screen shows. */
const REVIEW_STATUSES = ["pending_artist", "approved", "rejected", "rejected_by_critic"] as const;

async function timelineRow(artistId: string, id: string) {
  const [row] = await db.select().from(timelines).where(and(eq(timelines.id, id), eq(timelines.artistId, artistId)));
  if (!row) throw notFound("plan");
  return row;
}

export async function createTimeline(artistId: string, body: CreateTimelineRequest) {
  if (body.periodStart > body.periodEnd) throw badRequest("bad_range", "The start date must be before the end date.");
  if (body.type === "release_campaign" && !body.releaseDate) throw badRequest("release_date", "Tell me when the release comes out.");
  let releaseId: string | null = null;
  if (body.releaseDate) {
    const [rel] = await db
      .insert(releases)
      .values({ artistId, title: body.releaseTitle ?? "New release", releaseDate: body.releaseDate, status: "planned" })
      .returning({ id: releases.id });
    releaseId = rel!.id;
  }
  const [tl] = await db
    .insert(timelines)
    .values({
      artistId,
      type: body.type,
      goal: body.goal,
      releaseId,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      postsCount: body.postsCount,
      status: "generating",
    })
    .returning({ id: timelines.id });
  const timelineId = tl!.id;
  const jobId = await startJob({ type: "timeline.generate", steps: stepsFor("timeline.generate"), input: { timelineId }, artistId, timelineId });
  await db.update(timelines).set({ jobId }).where(eq(timelines.id, timelineId));
  return { timelineId, jobId };
}

export async function getTimeline(artistId: string, id: string): Promise<Timeline> {
  const row = await timelineRow(artistId, id);
  const [release, questions, postRows] = await Promise.all([
    row.releaseId ? db.select().from(releases).where(eq(releases.id, row.releaseId)).then((r) => r[0]) : undefined,
    db.select().from(pipelineQuestions).where(and(eq(pipelineQuestions.timelineId, id), isNull(pipelineQuestions.answer))).orderBy(asc(pipelineQuestions.askedAt)),
    db
      .select()
      .from(plannedPosts)
      .where(and(eq(plannedPosts.timelineId, id), eq(plannedPosts.kind, "content"), inArray(plannedPosts.status, [...REVIEW_STATUSES])))
      .orderBy(asc(plannedPosts.date), asc(plannedPosts.time)),
  ]);
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    goal: row.goal,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    postsCount: row.postsCount,
    release: release ? { title: release.title, date: release.releaseDate } : null,
    jobId: row.jobId,
    questions: questions.map((q) => ({ id: q.id, question: q.question, options: q.options, answer: q.answer })),
    posts: await hydratePlannedPosts(postRows),
  };
}

/** Answers to the pop-up questions; the pipeline resumes from the planner. */
export async function answerTimeline(artistId: string, id: string, answers: { questionId: string; answer: string }[]) {
  const row = await timelineRow(artistId, id);
  if (row.status !== "needs_input") throw conflict("bad_status", "This plan isn't waiting for an answer.");
  const now = new Date();
  for (const a of answers) {
    await db
      .update(pipelineQuestions)
      .set({ answer: a.answer, answeredAt: now })
      .where(and(eq(pipelineQuestions.id, a.questionId), eq(pipelineQuestions.timelineId, id)));
  }
  const jobId = await startJob({
    type: "timeline.generate",
    steps: stepsFor("timeline.generate").map((s) => (["brief", "ideas"].includes(s.key) ? { ...s, status: "done" as const } : s)),
    input: { timelineId: id, resumeFrom: "plan" },
    artistId,
    timelineId: id,
  });
  await db.update(timelines).set({ status: "generating", jobId }).where(eq(timelines.id, id));
  return { jobId };
}

export async function acceptAll(artistId: string, id: string): Promise<Timeline> {
  const row = await timelineRow(artistId, id);
  if (row.status !== "review" && row.status !== "active") throw conflict("bad_status", "This plan isn't ready for review yet.");
  const [artist] = await db.select({ userId: artists.userId }).from(artists).where(eq(artists.id, artistId));
  await db
    .update(plannedPosts)
    .set({ status: "approved", approvedAt: new Date(), approvedBy: artist?.userId ?? null })
    .where(and(eq(plannedPosts.timelineId, id), eq(plannedPosts.status, "pending_artist")));
  await db.update(timelines).set({ status: "active" }).where(eq(timelines.id, id));
  return getTimeline(artistId, id);
}

/**
 * /dev scenarios (plan/06): each one resets a demo artist into a known state
 * so screens and jobs can be built and tested without clicking through flows.
 * Only available while the demo is enabled. Never calls a paid service.
 */
import { spawn } from "node:child_process";
import { and, eq, inArray, lt } from "drizzle-orm";
import type { DevScenario } from "../contracts";
import { db } from "../db/client";
import * as t from "../db/schema";
import { buildContext, plannedPostId } from "../fixtures/build";
import { demoArtists, demoUserFor } from "../fixtures/index";
import { demoLabel } from "../fixtures/label";
import { seedDemo, seedDemoArtist } from "../fixtures/seed";
import { addDays, DEFAULT_TZ, todayIn, zonedInstant } from "../lib/dates";
import { demoId } from "../lib/demo-id";
import { stepsFor } from "../jobs/definitions";
import { config } from "../config";
import { ServiceError } from "./errors";
import { prepareUpload } from "./media";

type Result = { userId: string; redirectTo: string };

const resetArtist = (key: "trap" | "pop" | "folk", today: string) => db.transaction((tx) => seedDemoArtist(tx, key, today));

async function fresh(today: string): Promise<Result> {
  const { artistId } = await resetArtist("trap", today);
  await db.transaction(async (tx) => {
    for (const table of [t.notifications, t.dailyInsights, t.preferences, t.personas, t.goals, t.socialAccounts, t.posts, t.metricSnapshots] as const) {
      await tx.delete(table).where(eq(table.artistId, artistId));
    }
    await tx.delete(t.plannedPosts).where(eq(t.plannedPosts.artistId, artistId));
    await tx.delete(t.timelines).where(eq(t.timelines.artistId, artistId));
    await tx.delete(t.releases).where(eq(t.releases.artistId, artistId));
    await tx
      .update(t.artists)
      .set({ handles: {}, onboardingAnswers: null, providerProfileId: null, spotifyArtistId: null })
      .where(eq(t.artists.id, artistId));
  });
  return { userId: demoUserFor("trap").id, redirectTo: "/onboarding/connect" };
}

async function onboarded(today: string): Promise<Result> {
  const { artistId } = await resetArtist("trap", today);
  await db.delete(t.plannedPosts).where(eq(t.plannedPosts.artistId, artistId));
  await db.delete(t.timelines).where(eq(t.timelines.artistId, artistId));
  await db.delete(t.notifications).where(eq(t.notifications.artistId, artistId));
  return { userId: demoUserFor("trap").id, redirectTo: "/home" };
}

/** A fresh release campaign timeline for trap with no posts yet. */
async function newTrapTimeline(artistId: string, today: string, status: "needs_input" | "review") {
  const ctx = buildContext(demoArtists.trap, today);
  await db.delete(t.plannedPosts).where(and(eq(t.plannedPosts.artistId, artistId), eq(t.plannedPosts.kind, "content")));
  await db.delete(t.timelines).where(eq(t.timelines.artistId, artistId));
  const id = demoId(`trap/timeline/${status}`);
  await db.insert(t.timelines).values({
    id,
    artistId,
    type: "release_campaign",
    goal: demoArtists.trap.goal.title,
    goalId: ctx.goalId,
    releaseId: ctx.releaseId,
    periodStart: today,
    periodEnd: addDays(ctx.releaseDate, 7),
    postsCount: 8,
    status,
  });
  return { id, ctx };
}

async function needsInput(today: string): Promise<Result> {
  const { artistId } = await resetArtist("trap", today);
  const { id } = await newTrapTimeline(artistId, today, "needs_input");
  await db.insert(t.pipelineQuestions).values({
    timelineId: id,
    question: "Is the music video ready before release day?",
    options: ["Yes, it's ready", "No, it comes after"],
  });
  const steps = stepsFor("timeline.generate").map((s) => (["brief", "ideas"].includes(s.key) ? { ...s, status: "done" as const } : s));
  const [job] = await db
    .insert(t.jobs)
    .values({ type: "timeline.generate", status: "needs_input", steps, progress: 40, input: { timelineId: id }, artistId, timelineId: id, result: { timelineId: id, questions: 1 } })
    .returning({ id: t.jobs.id });
  await db.update(t.timelines).set({ jobId: job!.id }).where(eq(t.timelines.id, id));
  return { userId: demoUserFor("trap").id, redirectTo: `/timeline/${id}/generating` };
}

const REJECTED = [
  { format: "dance_challenge", title: "Beton dance challenge", reason: "Dance challenges aren't something you do. You said so in onboarding.", script: "Teach a 4-move dance on the hook." },
  { format: "skit", title: "Studio skit: producer vs. rapper", reason: "Skits aren't in your posts. Your studio clips are what works.", script: "Two-person comedy bit in the studio." },
  { format: "fit_check", title: "Fit check before the shoot", reason: "Fit checks don't fit your rider: you never post outfits.", script: "Outfit reveal, mirror shot." },
];

async function review(today: string): Promise<Result> {
  const { artistId } = await resetArtist("trap", today);
  const { id, ctx } = await newTrapTimeline(artistId, today, "review");
  const ideas = demoArtists.trap.planned(ctx).filter((i) => i.offset >= 0);
  const rows = Array.from({ length: 8 }, (_, i) => {
    const idea = ideas[i % ideas.length]!;
    const date = addDays(today, 1 + Math.round((i * 26) / 8));
    return {
      id: demoId(`trap/review/${i}`),
      timelineId: id,
      artistId,
      date,
      time: idea.time,
      platforms: idea.platforms,
      format: idea.format,
      title: i < ideas.length ? idea.title : `${idea.title} (part ${Math.floor(i / ideas.length) + 1})`,
      script: idea.script,
      caption: idea.caption,
      hashtags: idea.hashtags,
      why: idea.why,
      dataRefs: idea.refs,
      servesGoal: demoArtists.trap.goal.title,
      kind: "content" as const,
      status: "pending_artist" as const,
      criticVerdict: "approve" as const,
    };
  });
  const rejected = REJECTED.map((r, i) => ({
    id: demoId(`trap/review/rejected/${i}`),
    timelineId: id,
    artistId,
    date: addDays(today, 4 + i * 7),
    time: "19:00",
    platforms: ["tiktok" as const],
    format: r.format,
    title: r.title,
    script: r.script,
    caption: "",
    hashtags: [],
    why: "Trending in the genre.",
    dataRefs: [],
    servesGoal: demoArtists.trap.goal.title,
    kind: "content" as const,
    status: "rejected_by_critic" as const,
    criticVerdict: "reject" as const,
    criticReason: r.reason,
  }));
  await db.insert(t.plannedPosts).values([...rows, ...rejected]);
  return { userId: demoUserFor("trap").id, redirectTo: `/timeline/${id}/review` };
}

async function today_(today: string): Promise<Result> {
  await resetArtist("pop", today);
  const id = plannedPostId("pop", 0);
  // "Approved, no video yet": no caption either (the caption is written after the video).
  await db.update(t.plannedPosts).set({ status: "approved", caption: "", hashtags: [] }).where(eq(t.plannedPosts.id, id));
  await db.delete(t.media).where(eq(t.media.plannedPostId, id));
  return { userId: demoUserFor("pop").id, redirectTo: `/post/${id}` };
}

/** A small 9:16 test video made locally with ffmpeg (free; no AI). */
function makeDemoVideo(out: string) {
  return new Promise<void>((resolve, reject) => {
    const p = spawn(
      "ffmpeg",
      ["-y", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=6", "-f", "lavfi", "-i", "sine=frequency=220:duration=6", "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart", out],
      { stdio: "ignore" },
    );
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  });
}

async function mediaReady(today: string): Promise<Result> {
  const { artistId } = await resetArtist("pop", today);
  const id = plannedPostId("pop", 0);
  const file = await prepareUpload(artistId, "video/mp4");
  await makeDemoVideo(file.abs);
  await db.insert(t.media).values({ id: file.id, artistId, plannedPostId: id, kind: "edited", path: file.rel, mime: "video/mp4", durationSec: 6, width: 1080, height: 1920 });
  await db
    .update(t.plannedPosts)
    .set({ status: "media_ready", caption: "acoustic Neon, kitchen take. which line is yours?", hashtags: ["#neon", "#acoustic"] })
    .where(eq(t.plannedPosts.id, id));
  return { userId: demoUserFor("pop").id, redirectTo: `/post/${id}` };
}

async function posted(today: string): Promise<Result> {
  const { artistId } = await resetArtist("pop", today);
  const existing = await db
    .select({ id: t.plannedPosts.id })
    .from(t.plannedPosts)
    .where(and(eq(t.plannedPosts.artistId, artistId), eq(t.plannedPosts.status, "posted"), eq(t.plannedPosts.kind, "content")));
  // Fill up to 12 published posts from the artist's real (demo) post history, with matching publish records.
  const history = await db.select().from(t.posts).where(and(eq(t.posts.artistId, artistId), lt(t.posts.postedAt, zonedInstant(addDays(today, -9), "00:00", DEFAULT_TZ))));
  const extra = history.slice(0, Math.max(0, 12 - existing.length));
  if (extra.length) {
    const timelineId = demoId("pop/timeline/1");
    const rows = extra.map((p) => ({
      id: demoId(`pop/posted/${p.id}`),
      timelineId,
      artistId,
      date: todayIn(DEFAULT_TZ, p.postedAt),
      time: "19:00",
      platforms: [p.platform as "tiktok" | "instagram" | "youtube"],
      format: p.format ?? "other",
      title: p.caption.slice(0, 60) || (p.format ?? "post").replace(/_/g, " "),
      caption: p.caption,
      why: "Published from your plan.",
      dataRefs: [{ type: "post" as const, id: p.id, label: `${(p.views ?? 0).toLocaleString("en-US")} views` }],
      servesGoal: demoArtists.pop.goal.title,
      kind: "content" as const,
      status: "posted" as const,
      criticVerdict: "approve" as const,
    }));
    await db.insert(t.plannedPosts).values(rows).onConflictDoNothing();
    await db.insert(t.publishJobs).values(
      extra.map((p) => ({
        plannedPostId: demoId(`pop/posted/${p.id}`),
        platform: p.platform as "tiktok" | "instagram" | "youtube",
        provider: "demo" as const,
        status: "posted" as const,
        externalPostId: p.externalId,
        url: p.url ?? `https://example.com/demo/${p.platform}/${p.id}`,
      })),
    );
  }
  return { userId: demoUserFor("pop").id, redirectTo: "/analytics" };
}

async function missed(today: string): Promise<Result> {
  const { artistId } = await resetArtist("folk", today);
  const yesterday = addDays(today, -1);
  const [row] = await db
    .select()
    .from(t.plannedPosts)
    .where(and(eq(t.plannedPosts.artistId, artistId), eq(t.plannedPosts.kind, "content"), lt(t.plannedPosts.date, today), inArray(t.plannedPosts.status, ["missed", "approved", "posted"])))
    .orderBy(t.plannedPosts.date);
  const target = row ?? null;
  const id = target?.id ?? demoId("folk/missed/yesterday");
  if (target) {
    await db.update(t.plannedPosts).set({ status: "missed", date: yesterday }).where(eq(t.plannedPosts.id, id));
    await db.delete(t.publishJobs).where(eq(t.publishJobs.plannedPostId, id));
  } else {
    await db.insert(t.plannedPosts).values({ id, artistId, date: yesterday, time: "19:00", platforms: ["instagram"], format: "live_session", title: "Porch session, one song", kind: "content", status: "missed" });
  }
  const [post] = await db.select().from(t.plannedPosts).where(eq(t.plannedPosts.id, id));
  await db
    .insert(t.notifications)
    .values({
      artistId,
      type: "missed_post",
      title: "You missed a post",
      body: `${post!.title} didn't go out. Move it to tomorrow?`,
      deepLink: `/post/${id}`,
      plannedPostId: id,
      dueAt: zonedInstant(today, "10:00", DEFAULT_TZ),
      dedupeKey: `missed_post:${id}`,
    })
    .onConflictDoNothing();
  return { userId: demoUserFor("folk").id, redirectTo: `/calendar?date=${yesterday}` };
}

async function label(today: string): Promise<Result> {
  await seedDemo(db, today);
  return { userId: demoLabel.admin.id, redirectTo: "/label" };
}

const SCENARIOS: Record<DevScenario, (today: string) => Promise<Result>> = {
  fresh,
  onboarded,
  "needs-input": needsInput,
  review,
  today: today_,
  "media-ready": mediaReady,
  posted,
  missed,
  label,
};

export async function runDevScenario(id: DevScenario): Promise<Result> {
  if (!config.demoEnabled) throw new ServiceError(403, "demo_disabled", "Dev scenarios are turned off here.");
  return SCENARIOS[id](todayIn(DEFAULT_TZ));
}

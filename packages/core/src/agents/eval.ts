/**
 * Agent eval on the 3 demo artists (trap, pop, folk): runs the whole pipeline
 * (persona → brief → ideas → plan → needs_input → critic rounds → caption →
 * daily) and checks:
 *   (a) no banned format / neverDoes / rejected preference survives the critic
 *   (b) every approved post has non-empty dataRefs, all pointing to real ids
 *   (c) every caption matches persona.voice.captionLength
 * plus: outputs parse against the contracts, the trap dance challenge is
 * rejected, the planner asked its question, recommendations cite refs.
 *
 *   pnpm --filter @bckstage/core exec tsx src/agents/eval.ts          # demo, free
 *   pnpm --filter @bckstage/core exec tsx src/agents/eval.ts --live   # Claude: costs money, ask first
 *
 * Without --live it forces demo mode (BCKSTAGE_FORCE_DEMO=1) whatever .env says.
 */
// isLive() and the demo delay read the env at call time, so setting them here
// (after the hoisted imports) still applies to every agent call below.
const LIVE = process.argv.includes("--live");
if (!LIVE) process.env.BCKSTAGE_FORCE_DEMO = "1";
process.env.BCKSTAGE_AGENT_DELAY_MS ??= "0";

import type { z } from "zod";
import { isLive } from "../config";
import { CaptionOutput, CriticVerdict, DailyInsightsOutput, IdeaPool, PersonaSheet, PlannerOutput, TimelineBrief, type PlannedPostDraft } from "../contracts";
import { demoArtists, DEMO_ARTIST_KEYS, type DemoArtistKey } from "../fixtures";
import { todayIn } from "../lib/dates";
import { costMeter } from "./client";
import {
  buildContext,
  calendarFromFixture,
  dailyFromFixture,
  preferencesFromFixture,
  statsFromFixture,
  timelineFromFixture,
  trendsFromFixtures,
} from "./dev/fixture-inputs";
import { agents } from "./index";
import { bannedFormatsIn, captionLengthOk, itemMatches, pillarAllows, postText } from "./policy";
import { refIndexFor } from "./refs";

const MAX_ROUNDS = 2;

type Row = {
  artist: string;
  posts: string;
  rejected: number;
  bannedSurvived: number;
  refsOk: string;
  captionsOk: string;
  question: string;
  contracts: string;
  extra: string;
  costUsd: number;
  pass: boolean;
  notes: string[];
};

function check<S extends z.ZodType>(schema: S, value: unknown, name: string, notes: string[]): boolean {
  const r = schema.safeParse(value);
  if (!r.success) notes.push(`${name} doesn't match the contract: ${r.error.issues[0]?.message ?? "invalid"}`);
  return r.success;
}

async function evalArtist(key: DemoArtistKey, today: string): Promise<Row> {
  const fx = demoArtists[key];
  const fctx = buildContext(fx, today);
  const stats = statsFromFixture(fx, fctx);
  const ctx = { artistId: fctx.artistId, timelineId: null };
  const notes: string[] = [];
  const costBefore = costMeter.costUsd;
  let contractsOk = true;

  // Onboarding
  const draft = await agents.draftPersona(ctx, { stats });
  const persona = await agents.finalizePersona(ctx, { draft, answers: fx.answers(fctx), stats });
  contractsOk &&= check(PersonaSheet, persona, "persona", notes);

  // Timeline
  const timeline = timelineFromFixture(fx, fctx);
  const calendar = calendarFromFixture(fx, fctx);
  const preferences = preferencesFromFixture(fx);
  const trends = trendsFromFixtures();
  const brief = await agents.brief(ctx, { persona, timeline, answers: {}, preferences });
  contractsOk &&= check(TimelineBrief, brief, "brief", notes);
  const ideas = await agents.ideaPool(ctx, { persona, brief, stats, trends, preferences });
  contractsOk &&= check(IdeaPool, ideas, "ideas", notes);

  const first = await agents.plan(ctx, { persona, brief, ideas, calendar, answers: {} });
  contractsOk &&= check(PlannerOutput, first, "plan", notes);
  const question = first.questions[0] ?? null;
  const answers: Record<string, string> = question ? { [question.question]: question.options?.[0] ?? "Yes" } : {};
  const planned = question ? await agents.plan(ctx, { persona, brief, ideas, calendar, answers, noMoreQuestions: true }) : first;
  if (question && planned.questions.length) notes.push("planner asked again after noMoreQuestions");

  // Critic rounds: rejected posts go back to the planner with the reason, at most 2 times.
  let pending: PlannedPostDraft[] = planned.posts;
  const approved: PlannedPostDraft[] = [];
  const rejectedLog: { post: PlannedPostDraft; reason: string; round: number }[] = [];
  for (let round = 0; round <= MAX_ROUNDS && pending.length; round++) {
    const verdict = await agents.critique(ctx, { persona, preferences, posts: pending });
    contractsOk &&= check(CriticVerdict, verdict, "critic", notes);
    const feedback: { post: PlannedPostDraft; reason: string; fix: string | null }[] = [];
    pending.forEach((post, i) => {
      const v = verdict.verdicts.find((x) => x.postIndex === i);
      if (!v || v.verdict === "approve") approved.push(post);
      else {
        rejectedLog.push({ post, reason: v.reason, round });
        feedback.push({ post, reason: v.reason, fix: v.fix });
      }
    });
    if (!feedback.length || round === MAX_ROUNDS) break;
    pending = (await agents.plan(ctx, { persona, brief, ideas, calendar, answers, feedback, noMoreQuestions: true })).posts;
  }
  approved.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  // (a) nothing banned survives
  const banned = approved.filter((p) => {
    const text = postText(p);
    return (
      bannedFormatsIn(text).some((b) => !pillarAllows(b, persona)) ||
      persona.neverDoes.some((n) => itemMatches(n.item, text)) ||
      preferences.some((pr) => pr.kind === "rejected_format" && itemMatches(pr.value, text))
    );
  });
  // (b) refs are non-empty and real
  const index = refIndexFor({ stats, persona, ideas, trends, answers, calendar });
  const badRefs = approved.filter((p) => p.dataRefs.length === 0 || p.dataRefs.some((r) => !index.has(r.id)));
  // (c) caption length
  const badCaptions = approved.filter((p) => !captionLengthOk(p.caption, persona.voice.captionLength).ok);
  for (const p of badCaptions) notes.push(`caption "${p.caption}" doesn't fit ${persona.voice.captionLength}`);
  for (const p of badRefs) notes.push(`"${p.title}" has missing/unknown refs`);
  for (const p of banned) notes.push(`banned format survived: "${p.title}"`);
  const takenDays = new Set(calendar.taken.map((t) => t.date));
  for (const p of approved) if (takenDays.has(p.date)) notes.push(`"${p.title}" double-books ${p.date}`);

  // Caption mode + its critic, daily insight, covers, screenshot
  let extraOk = true;
  const sample = approved[0];
  if (sample) {
    const cap = await agents.caption(ctx, { persona, post: sample, framePaths: [] });
    extraOk &&= check(CaptionOutput, cap, "caption", notes);
    if (!captionLengthOk(cap.caption, persona.voice.captionLength).ok) (extraOk = false), notes.push(`caption mode broke the length: "${cap.caption}"`);
    const capVerdict = await agents.critiqueCaption(ctx, { persona, caption: cap });
    if (capVerdict.verdicts[0]?.verdict !== "approve") notes.push(`caption critic: ${capVerdict.verdicts[0]?.reason}`);
  }
  const daily = await agents.dailyInsights(ctx, { persona, stats, today, trends, refs: [], ...dailyFromFixture(fx, fctx) });
  extraOk &&= check(DailyInsightsOutput, daily, "daily", notes);
  const dailyIndex = refIndexFor({ stats, persona, trends });
  if (daily.recommendations.some((r) => r.dataRefs.length === 0 || r.dataRefs.some((d) => !dailyIndex.has(d.id)))) {
    extraOk = false;
    notes.push("a recommendation has missing/unknown refs");
  }
  const mascotRefs = (daily.mascotMessage as { dataRefs?: { id: string }[] }).dataRefs ?? [];
  if (mascotRefs.some((d) => !dailyIndex.has(d.id))) (extraOk = false), notes.push("mascot cites an unknown ref");
  if (/\d/.test(daily.mascotMessage.text) && !mascotRefs.length) notes.push("mascot quotes a number without refs");
  const covers = await agents.coverPrompts(ctx, { persona, release: { title: fx.release.title }, mood: fx.answers(fctx).threeWords });
  if (covers.prompts.length !== 4) (extraOk = false), notes.push(`cover prompts: ${covers.prompts.length}, expected 4`);
  if (!LIVE) {
    const shot = await agents.readScreenshot(ctx, { imagePath: "/nonexistent.png" });
    if (shot.readable || shot.metrics.length) (extraOk = false), notes.push("screenshot reader invented numbers");
  }

  // Expectations from the plan (plan/03): the trap dance challenge is rejected.
  const danceRejected = rejectedLog.some((r) => /danc/i.test(postText(r.post)));
  if (key === "trap" && !LIVE && !danceRejected) notes.push("trap: the dance challenge was not rejected");
  if (!LIVE && !question) notes.push("planner didn't ask its question");
  if (approved.length !== brief.postsCount) notes.push(`${approved.length}/${brief.postsCount} posts survived the critic`);

  const pass =
    banned.length === 0 &&
    badRefs.length === 0 &&
    badCaptions.length === 0 &&
    contractsOk &&
    extraOk &&
    (key !== "trap" || LIVE || danceRejected) &&
    (LIVE || !!question);

  const rejectSummary = rejectedLog.map((r) => `r${r.round + 1} "${r.post.title}": ${r.reason}`);
  return {
    artist: `${key} (${fx.name})`,
    posts: `${approved.length}/${brief.postsCount}`,
    rejected: rejectedLog.length,
    bannedSurvived: banned.length,
    refsOk: `${approved.length - badRefs.length}/${approved.length}`,
    captionsOk: `${approved.length - badCaptions.length}/${approved.length} (${persona.voice.captionLength})`,
    question: question ? `${question.question} [${question.options?.join(" / ") ?? ""}]` : "none",
    contracts: contractsOk ? "ok" : "FAIL",
    extra: extraOk ? "ok" : "FAIL",
    costUsd: costMeter.costUsd - costBefore,
    pass,
    notes: [...rejectSummary, ...notes, `mascot (${daily.mascotMessage.pose}): ${daily.mascotMessage.text}`, ...approved.map((p) => `  ${p.date} ${p.time} [${p.format}] ${p.title} | "${p.caption}" | refs ${p.dataRefs.length}`)],
  };
}

function table(rows: Row[]) {
  const cols: [string, (r: Row) => string][] = [
    ["artist", (r) => r.artist],
    ["posts", (r) => r.posts],
    ["rejected", (r) => String(r.rejected)],
    ["banned survived", (r) => String(r.bannedSurvived)],
    ["refs ok", (r) => r.refsOk],
    ["captions ok", (r) => r.captionsOk],
    ["contracts", (r) => r.contracts],
    ["caption/daily/cover", (r) => r.extra],
    ["cost", (r) => `$${r.costUsd.toFixed(3)}`],
    ["result", (r) => (r.pass ? "PASS" : "FAIL")],
  ];
  const widths = cols.map(([h, f]) => Math.max(h.length, ...rows.map((r) => f(r).length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i]!)).join(" | ");
  console.log(line(cols.map(([h]) => h)));
  console.log(widths.map((w) => "-".repeat(w)).join("-+-"));
  for (const r of rows) console.log(line(cols.map(([, f]) => f(r))));
}

async function main() {
  if (LIVE && !isLive("anthropic")) {
    console.error("--live needs LIVE_INTEGRATIONS=anthropic and ANTHROPIC_API_KEY. Refusing to run.");
    process.exit(2);
  }
  const today = todayIn();
  console.log(`Agent eval · ${LIVE ? "LIVE (Claude, costs money)" : "demo (no network)"} · today ${today}\n`);
  const rows: Row[] = [];
  for (const key of DEMO_ARTIST_KEYS) rows.push(await evalArtist(key, today));
  table(rows);
  for (const r of rows) {
    console.log(`\n${r.artist}`);
    console.log(`  planner question: ${r.question}`);
    for (const n of r.notes) console.log(`  ${n}`);
  }
  console.log(
    `\nTotal: ${costMeter.calls} Claude calls, ${costMeter.failures} failed, ${costMeter.inputTokens.toLocaleString("en-US")} in / ${costMeter.outputTokens.toLocaleString("en-US")} out tokens, $${costMeter.costUsd.toFixed(3)}`,
  );
  const ok = rows.every((r) => r.pass);
  console.log(ok ? "\nEVAL PASSED" : "\nEVAL FAILED");
  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error(err instanceof Error ? `${err.name}: ${err.message}` : err);
  process.exit(1);
});

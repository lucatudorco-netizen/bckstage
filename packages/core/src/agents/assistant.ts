/**
 * Agent 2, the assistant (live, Claude): final persona, timeline brief, daily insight.
 * The critic role lives in critic.ts.
 */
import { z } from "zod";
import { DailyInsightsOutput, PersonaSheet, TimelineBrief, type DataRef, type MascotMessage } from "../contracts";
import { humanizeQuestions } from "../rules/humanQuestions";
import { runAgent } from "./client";
import { personaDossier, preferencesDossier, statsDossier, trendsDossier } from "./dossier";
import { itemMatches } from "./policy";
import { ASSISTANT_BRIEF, ASSISTANT_DAILY, ASSISTANT_FINALIZE } from "./prompts";
import { refIndexFor } from "./refs";
import { poseFor, safeLink, sanitizePersona, splitNeverDo } from "./shared";
import type { AgentApi } from "./types";

export const finalizePersona: AgentApi["finalizePersona"] = async (ctx, { draft, answers, stats }) => {
  const sheet = await runAgent({
    agent: "assistant.finalizePersona",
    ctx,
    schema: PersonaSheet,
    system: ASSISTANT_FINALIZE,
    stable: [statsDossier(stats), `<draft_rider>\n${JSON.stringify(draft, null, 1)}\n</draft_rider>`],
    volatile: answers
      ? `<artist_answers>\n${JSON.stringify(answers, null, 1)}\n</artist_answers>\nWrite the final rider.`
      : "The artist skipped the questions. Write the final rider from the draft and the data; selfVsData stays empty.",
    effort: "high",
    maxTokens: 16000,
    inputSummary: { answers: answers ?? null },
  });
  // The artist's own "never do" items are hard limits: make sure none got lost.
  const neverDoes = [...sheet.neverDoes];
  for (const item of splitNeverDo(answers?.neverDo)) {
    if (!neverDoes.some((n) => itemMatches(item, n.item) || itemMatches(n.item, item))) {
      neverDoes.push({ item, reason: "Said so in onboarding", from: "artist" });
    }
  }
  const index = refIndexFor({ stats, persona: draft });
  return sanitizePersona({ ...sheet, neverDoes, selfVsData: answers ? sheet.selfVsData : [] }, stats, index);
};

/** The brief plus the clarifying questions, asked right away (not after the plan). Internal schema. */
const BriefWithQuestions = TimelineBrief.extend({
  questions: z.array(z.object({ question: z.string(), options: z.array(z.string()) })),
});

export const brief: AgentApi["brief"] = async (ctx, { persona, timeline, answers, preferences }) => {
  const out = await runAgent({
    agent: "assistant.brief",
    ctx,
    schema: BriefWithQuestions,
    system: ASSISTANT_BRIEF,
    stable: [personaDossier(persona), preferencesDossier(preferences)],
    volatile: [
      "<plan_request>",
      JSON.stringify(timeline, null, 1),
      "</plan_request>",
      "<wizard_answers>",
      JSON.stringify(answers, null, 1),
      "</wizard_answers>",
      Object.keys(answers).length
        ? "The artist already answered the questions above: return an empty questions list. Write the brief."
        : "Write the brief and the (at most 2) clarifying questions.",
    ].join("\n"),
    effort: "medium",
    maxTokens: 3000,
    inputSummary: { timeline },
  });
  // Facts of the request are not the model's to change.
  return {
    ...out,
    goal: timeline.goal,
    type: timeline.type,
    period: { start: timeline.periodStart, end: timeline.periodEnd },
    postsCount: timeline.postsCount,
    release: timeline.release ? { title: timeline.release.title, date: timeline.release.date } : null,
    deadline: timeline.release && timeline.type === "release_campaign" ? timeline.release.date : timeline.periodEnd,
    openQuestions: out.openQuestions.slice(0, 2),
    questions: Object.keys(answers).length ? [] : humanizeQuestions(out.questions, { releaseTitle: timeline.release?.title }),
  };
};

export const dailyInsights: AgentApi["dailyInsights"] = async (ctx, input) => {
  const out = await runAgent({
    agent: "assistant.dailyInsights",
    ctx,
    schema: DailyInsightsOutput,
    system: ASSISTANT_DAILY,
    stable: [statsDossier(input.stats), personaDossier(input.persona)],
    volatile: [
      `TODAY: ${input.today}`,
      `TODAY'S POST: ${input.todayPost ? JSON.stringify(input.todayPost) : "none"}`,
      `MISSED YESTERDAY: ${input.missedYesterday ? JSON.stringify(input.missedYesterday) : "nothing"}`,
      `NEXT DEADLINE: ${input.nextDeadline ? JSON.stringify(input.nextDeadline) : "none"}`,
      `GOAL: ${input.goal ? JSON.stringify(input.goal) : "none set"}`,
      `CITABLE REFS (in addition to the artist data): ${JSON.stringify(input.refs)}`,
      trendsDossier(input.trends),
      "Write today's mascot message and recommendations.",
    ].join("\n"),
    effort: "medium",
    maxTokens: 6000,
    inputSummary: { today: input.today, todayPost: input.todayPost?.id ?? null },
  });
  const index = refIndexFor({ stats: input.stats, persona: input.persona, trends: input.trends, refs: input.refs });
  const recommendations = out.recommendations
    .map((r) => ({ ...r, dataRefs: index.clean(r.dataRefs), action: r.action && safeLink(r.action.deepLink) ? r.action : null }))
    // Contract: every recommendation cites at least one ref from the input; drop the rest.
    .filter((r) => r.dataRefs.length > 0)
    .slice(0, 3);
  // Mascot refs (optional in the contract): only real ids, and only when the text quotes a number.
  const modelMascot = out.mascotMessage as MascotMessage & { dataRefs?: DataRef[] };
  const mascotRefs = index.clean(modelMascot.dataRefs ?? []);
  const fallbackRefs = recommendations[0]?.dataRefs.slice(0, 2) ?? [];
  const mascot: MascotMessage & { dataRefs?: DataRef[] } = {
    text: modelMascot.text,
    pose: poseFor(input),
    deepLink: safeLink(modelMascot.deepLink),
  };
  if (/\d/.test(mascot.text)) {
    const refs = mascotRefs.length ? mascotRefs : fallbackRefs;
    if (refs.length) mascot.dataRefs = refs;
  }
  return { mascotMessage: mascot, recommendations };
};

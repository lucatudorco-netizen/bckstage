/**
 * Agent 3, the planner (live, Claude): the post calendar, captions for uploads,
 * cover prompts.
 */
import { z } from "zod";
import { CaptionOutput, PlannerOutput, type PlannedPostDraft } from "../contracts";
import { runAgent } from "./client";
import { ideasDossier, personaDossier } from "./dossier";
import { PLANNER, PLANNER_CAPTION, PLANNER_COVER } from "./prompts";
import { refIndexFor } from "./refs";
import { cleanHashtags } from "./shared";
import { humanizeIsoDates } from "../rules/humanQuestions";
import type { AgentApi } from "./types";

const PUBLISHABLE = new Set(["tiktok", "instagram", "youtube", "facebook"]);

export const plan: AgentApi["plan"] = async (ctx, input) => {
  const { persona, brief, ideas, calendar, answers, feedback, noMoreQuestions } = input;
  const fixing = !!feedback?.length;
  const out = await runAgent({
    agent: fixing ? "planner.fix" : "planner.plan",
    ctx,
    schema: PlannerOutput,
    system: PLANNER,
    // Stable across the needs_input re-run and the critic rounds of one timeline.
    stable: [
      personaDossier(persona),
      ideasDossier(ideas),
      `<brief>\n${JSON.stringify(brief, null, 1)}\n</brief>`,
      `<calendar>\nToday: ${calendar.today}\nFixed (release deadlines and key moments): ${JSON.stringify(calendar.fixed)}\nTaken (don't book these days): ${JSON.stringify(calendar.taken)}\n</calendar>`,
    ],
    volatile: [
      `<answers>\n${JSON.stringify(answers)}\n</answers>`,
      noMoreQuestions || fixing ? "Don't ask any more questions: return an empty questions list." : "Ask questions only if something essential is missing.",
      fixing
        ? `<critic_feedback>\n${JSON.stringify(feedback!.map((f, i) => ({ item: i, post: f.post, reason: f.reason, fix: f.fix })), null, 1)}\n</critic_feedback>\nReturn exactly ${feedback!.length} replacement post(s), one per feedback item, in the same order.`
        : `Plan exactly ${brief.postsCount} posts between ${brief.period.start} and ${brief.period.end}.`,
    ].join("\n"),
    effort: "medium",
    maxTokens: 12000,
    inputSummary: { postsCount: brief.postsCount, fixing: feedback?.length ?? 0, answers },
  });
  return guardPlan(out, input);
};

/** Code guardrails: real refs only, valid platforms/dates, exact count, no questions when told not to ask. */
export function guardPlan(out: PlannerOutput, input: Parameters<AgentApi["plan"]>[1]): PlannerOutput {
  const { persona, brief, ideas, calendar, answers, feedback, noMoreQuestions } = input;
  const fixing = !!feedback?.length;
  const index = refIndexFor({ persona, ideas, answers, calendar });
  const taken = new Set(calendar.taken.map((t) => t.date));
  const start = brief.period.start > calendar.today ? brief.period.start : calendar.today;
  const fallbackPlatform = persona.audience.mainPlatform && PUBLISHABLE.has(persona.audience.mainPlatform) ? persona.audience.mainPlatform : "instagram";

  const clean = (p: PlannedPostDraft): PlannedPostDraft => {
    const platforms = p.platforms.map((x) => x.toLowerCase()).filter((x) => PUBLISHABLE.has(x));
    return {
      ...p,
      // Text people read: dates as "Sat 14 Dec", never ISO (the date/time fields stay ISO).
      title: humanizeIsoDates(p.title),
      script: humanizeIsoDates(p.script),
      why: humanizeIsoDates(p.why),
      servesGoal: humanizeIsoDates(p.servesGoal),
      platforms: platforms.length ? [...new Set(platforms)] : [fallbackPlatform],
      hashtags: cleanHashtags(p.hashtags),
      dataRefs: index.clean(p.dataRefs),
    };
  };

  let posts = out.posts.map(clean);
  if (fixing) {
    posts = posts.slice(0, feedback!.length);
  } else {
    posts = posts.filter((p) => p.date >= start && p.date <= brief.period.end && !taken.has(p.date)).slice(0, brief.postsCount);
  }
  posts.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return { posts, questions: noMoreQuestions || fixing ? [] : out.questions.slice(0, 2) };
}

export const caption: AgentApi["caption"] = async (ctx, { persona, post, framePaths }) => {
  const out = await runAgent({
    agent: "planner.caption",
    ctx,
    schema: CaptionOutput,
    system: PLANNER_CAPTION,
    stable: [personaDossier(persona)],
    volatile: [
      `<post>\n${JSON.stringify(post, null, 1)}\n</post>`,
      framePaths.length ? `The ${framePaths.length} image(s) above are keyframes of the uploaded video.` : "No keyframes available; write from the post plan.",
      "Write the caption and hashtags.",
    ].join("\n"),
    images: framePaths.slice(0, 6),
    effort: "medium",
    maxTokens: 4000,
    inputSummary: { title: post.title, frames: framePaths.length },
  });
  return { caption: out.caption.trim(), hashtags: cleanHashtags(out.hashtags) };
};

const CoverPrompts = z.object({ prompts: z.array(z.string()) });

export const coverPrompts: AgentApi["coverPrompts"] = async (ctx, { persona, release, mood }) => {
  const out = await runAgent({
    agent: "planner.coverPrompts",
    ctx,
    schema: CoverPrompts,
    system: PLANNER_COVER,
    stable: [personaDossier(persona)],
    volatile: `Release title: ${JSON.stringify(release.title)}\nMood words: ${JSON.stringify(mood)}\nWrite exactly 4 prompts.`,
    effort: "medium",
    maxTokens: 3000,
    inputSummary: { release: release.title, mood },
  });
  return { prompts: out.prompts.map((p) => p.trim()).filter(Boolean).slice(0, 4) };
};

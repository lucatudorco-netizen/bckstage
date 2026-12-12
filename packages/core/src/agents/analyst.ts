/**
 * Agent 1, the analyst (live, Claude): persona draft, idea pool, screenshot reading.
 */
import { IdeaPool, PersonaDraft, ScreenshotMetrics } from "../contracts";
import { runAgent } from "./client";
import { personaDossier, preferencesDossier, statsDossier, trendsDossier } from "./dossier";
import { bannedFormatsIn, itemMatches, matchPillar, pillarAllows } from "./policy";
import { ANALYST_IDEAS, ANALYST_PERSONA, ANALYST_SCREENSHOT } from "./prompts";
import { refIndexFor } from "./refs";
import { sanitizePersona } from "./shared";
import type { AgentApi } from "./types";

export const draftPersona: AgentApi["draftPersona"] = async (ctx, { stats, imagePaths }) => {
  const draft = await runAgent({
    agent: "analyst.draftPersona",
    ctx,
    schema: PersonaDraft,
    system: ANALYST_PERSONA,
    stable: [statsDossier(stats)],
    volatile: [
      "Draft the rider for this artist from the data above.",
      imagePaths?.length ? `The ${imagePaths.length} image(s) above are covers of their recent posts.` : "No post covers are available.",
      "Return only what the data supports.",
    ].join("\n"),
    images: imagePaths,
    effort: "high",
    maxTokens: 16000,
    inputSummary: { posts: stats.posts.length, formats: stats.formats.length, missing: stats.missing },
  });
  return sanitizePersona(draft, stats, refIndexFor({ stats }));
};

export const ideaPool: AgentApi["ideaPool"] = async (ctx, { persona, brief, stats, trends, preferences }) => {
  const pool = await runAgent({
    agent: "analyst.ideaPool",
    ctx,
    schema: IdeaPool,
    system: ANALYST_IDEAS,
    stable: [statsDossier(stats), personaDossier(persona), preferencesDossier(preferences)],
    volatile: [trendsDossier(trends), "<brief>", JSON.stringify(brief, null, 1), "</brief>", "Build the idea pool for this brief."].join("\n"),
    effort: "medium",
    maxTokens: 12000,
    inputSummary: { brief: brief.goal, trends: trends.length },
  });
  return guardIdeas(pool, { persona, stats, trends, preferences });
};

/**
 * Code guardrails on an idea pool: refs must exist; ideas without evidence,
 * in a banned format, outside the pillars (trends) or against neverDoes /
 * preferences move to `excluded` with the reason.
 */
export function guardIdeas(pool: IdeaPool, input: Pick<Parameters<AgentApi["ideaPool"]>[1], "persona" | "stats" | "trends" | "preferences">): IdeaPool {
  const index = refIndexFor({ stats: input.stats, persona: input.persona, trends: input.trends });
  const ideas: IdeaPool["ideas"] = [];
  const excluded = [...pool.excluded];
  for (const idea of pool.ideas) {
    const evidence = index.clean(idea.evidence);
    const text = `${idea.format.replace(/[_-]+/g, " ")} | ${idea.title} | ${idea.rationale}`;
    const never = input.persona.neverDoes.find((n) => itemMatches(n.item, text));
    const pref = input.preferences.find((p) => p.kind === "rejected_format" && itemMatches(p.value, text));
    const banned = bannedFormatsIn(text).find((b) => !pillarAllows(b, input.persona));
    const reason = never
      ? `On the never-do list: ${never.item}`
      : pref
        ? `Rejected before: ${pref.value}`
        : banned
          ? `${banned.label} aren't part of what the artist posts`
          : evidence.length === 0
            ? "No data from the artist's own posts behind it"
            : idea.source === "trend" && !matchPillar(idea.format, input.persona)
              ? "The trend doesn't connect to an existing content pillar"
              : null;
    if (reason) excluded.push({ title: idea.title, reason });
    else ideas.push({ ...idea, evidence });
  }
  return { ideas, excluded };
}

export const readScreenshot: AgentApi["readScreenshot"] = async (ctx, { imagePath }) => {
  const out = await runAgent({
    agent: "analyst.readScreenshot",
    ctx,
    schema: ScreenshotMetrics,
    system: ANALYST_SCREENSHOT,
    stable: [],
    volatile: "Read the analytics numbers visible in this screenshot.",
    images: [imagePath],
    effort: "medium",
    maxTokens: 4000,
  });
  // Never keep numbers from an image the model itself calls unreadable.
  return out.readable ? { ...out, metrics: out.metrics.filter((m) => Number.isFinite(m.value)) } : { ...out, metrics: [] };
};

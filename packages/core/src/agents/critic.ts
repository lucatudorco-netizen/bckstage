/**
 * The critic (Agent 2's third role, live, Claude). Claude judges what needs
 * judgement (generic why, goal fit, voice); the hard rules in policy.ts are
 * applied on top and always win on a reject, so a banned format, a neverDoes
 * hit, a missing ref or a wrong caption length can't get through.
 */
import { CriticVerdict } from "../contracts";
import { runAgent } from "./client";
import { personaDossier, preferencesDossier } from "./dossier";
import { captionVerdict, ruleVerdict } from "./policy";
import { CRITIC } from "./prompts";
import type { AgentApi } from "./types";

export const critique: AgentApi["critique"] = async (ctx, { persona, preferences, posts }) => {
  if (posts.length === 0) return { verdicts: [] };
  const out = await runAgent({
    agent: "critic.critique",
    ctx,
    schema: CriticVerdict,
    system: CRITIC,
    stable: [personaDossier(persona), preferencesDossier(preferences)],
    volatile: [
      "<posts>",
      JSON.stringify(posts.map((post, postIndex) => ({ postIndex, ...post })), null, 1),
      "</posts>",
      `Return exactly ${posts.length} verdicts, postIndex 0 to ${posts.length - 1}.`,
    ].join("\n"),
    // medium: the hard rules in policy.ts already guarantee the rejects that matter.
    effort: "medium",
    maxTokens: 8000,
    inputSummary: { posts: posts.length },
  });
  return {
    verdicts: posts.map((post, postIndex) => {
      const rule = ruleVerdict(persona, preferences, post);
      if (rule.verdict === "reject") return { postIndex, ...rule };
      const model = out.verdicts.find((v) => v.postIndex === postIndex);
      return model ? { ...model, postIndex } : { postIndex, ...rule };
    }),
  };
};

export const critiqueCaption: AgentApi["critiqueCaption"] = async (ctx, { persona, caption }) => {
  const rule = captionVerdict(persona, caption);
  if (rule.verdict === "reject") {
    // No need to pay for a call when a hard rule already fails.
    return { verdicts: [{ postIndex: 0, ...rule }] };
  }
  const out = await runAgent({
    agent: "critic.caption",
    ctx,
    schema: CriticVerdict,
    system: CRITIC,
    stable: [personaDossier(persona)],
    volatile: `<caption>\n${JSON.stringify(caption, null, 1)}\n</caption>\nJudge only the caption and hashtags (voice, length, language, emoji, hashtags, neverDoes). Return exactly one verdict with postIndex 0.`,
    effort: "medium",
    maxTokens: 4000,
  });
  const model = out.verdicts[0];
  return { verdicts: [model ? { ...model, postIndex: 0 } : { postIndex: 0, ...rule }] };
};

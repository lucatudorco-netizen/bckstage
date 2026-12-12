/** Live agents (Claude). Only reached through agents/index.ts when isLive("anthropic"). */
import { draftPersona, ideaPool, readScreenshot } from "./analyst";
import { brief, dailyInsights, finalizePersona } from "./assistant";
import { critique, critiqueCaption } from "./critic";
import { caption, coverPrompts, plan } from "./planner";
import type { AgentApi } from "./types";

export const liveAgents: AgentApi = {
  draftPersona,
  finalizePersona,
  brief,
  ideaPool,
  plan,
  critique,
  caption,
  critiqueCaption,
  dailyInsights,
  readScreenshot,
  coverPrompts,
};

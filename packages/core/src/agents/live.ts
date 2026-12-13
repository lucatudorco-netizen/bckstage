import { draftPersona, ideaPool } from "./analyst";
import { brief, dailyInsights, finalizePersona } from "./assistant";
import { critique, critiqueCaption } from "./critic";
import { caption, plan } from "./planner";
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
};

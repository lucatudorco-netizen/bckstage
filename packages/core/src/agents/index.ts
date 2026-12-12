/**
 * The AI agents (plan/03-agenti-ai.md). `agents` picks live (Claude) or demo
 * per call: live only when isLive("anthropic"), i.e. LIVE_INTEGRATIONS includes
 * "anthropic", a key is set, and BCKSTAGE_FORCE_DEMO isn't 1.
 */
import { isLive } from "../config";
import { demoAgents } from "./demo";
import { liveAgents } from "./live";
import type { AgentApi } from "./types";

const impl = (): AgentApi => (isLive("anthropic") ? liveAgents : demoAgents);

export const agents: AgentApi = {
  draftPersona: (ctx, input) => impl().draftPersona(ctx, input),
  finalizePersona: (ctx, input) => impl().finalizePersona(ctx, input),
  brief: (ctx, input) => impl().brief(ctx, input),
  ideaPool: (ctx, input) => impl().ideaPool(ctx, input),
  plan: (ctx, input) => impl().plan(ctx, input),
  critique: (ctx, input) => impl().critique(ctx, input),
  caption: (ctx, input) => impl().caption(ctx, input),
  critiqueCaption: (ctx, input) => impl().critiqueCaption(ctx, input),
  dailyInsights: (ctx, input) => impl().dailyInsights(ctx, input),
  readScreenshot: (ctx, input) => impl().readScreenshot(ctx, input),
  coverPrompts: (ctx, input) => impl().coverPrompts(ctx, input),
};

export { AgentError, costMeter } from "./client";
export { BANNED_FORMATS } from "./policy";
export type * from "./types";

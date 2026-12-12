/**
 * Demo agents: deterministic, no network, used whenever !isLive("anthropic").
 * Each call waits 300-900 ms so the progress screens move like the real thing
 * (BCKSTAGE_AGENT_DELAY_MS=0 turns that off for scripts).
 */
import type { AgentApi } from "../types";
import { caption, coverPrompts, critique, critiqueCaption, dailyInsights, readScreenshot } from "./misc";
import { draftPersona, finalizePersona } from "./persona";
import { brief, ideaPool, plan } from "./timeline";

function delayMs(): number {
  const fixed = process.env.BCKSTAGE_AGENT_DELAY_MS;
  if (fixed != null && fixed.trim() !== "") return Math.max(0, Number(fixed) || 0);
  return 300 + Math.floor(Math.random() * 600);
}

function slow<F extends (...args: never[]) => Promise<unknown>>(fn: F): F {
  return (async (...args: Parameters<F>) => {
    const ms = delayMs();
    if (ms > 0) await new Promise((r) => setTimeout(r, ms));
    return fn(...args);
  }) as F;
}

export const demoAgents: AgentApi = {
  draftPersona: slow(draftPersona),
  finalizePersona: slow(finalizePersona),
  brief: slow(brief),
  ideaPool: slow(ideaPool),
  plan: slow(plan),
  critique: slow(critique),
  caption: slow(caption),
  critiqueCaption: slow(critiqueCaption),
  dailyInsights: slow(dailyInsights),
  readScreenshot: slow(readScreenshot),
  coverPrompts: slow(coverPrompts),
};

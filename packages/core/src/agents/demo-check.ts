/**
 * Free self-check of the demo agents: the eval in forced demo mode.
 *   pnpm --filter @bckstage/core exec tsx src/agents/demo-check.ts
 * Never touches the network or the DB (demo agents don't log to agent_runs).
 */
process.env.BCKSTAGE_FORCE_DEMO = "1";
process.argv = process.argv.filter((a) => a !== "--live");
await import("./eval");
export {};

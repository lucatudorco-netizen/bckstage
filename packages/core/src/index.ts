// @bckstage/core: contracts, DB, fixtures, agents, integrations, rules and services.
// Import from subpaths so the frontend never pulls server code:
//   @bckstage/core/contracts  → Zod schemas + types (safe for apps/web)
//   @bckstage/core/db         → Drizzle client (server only)
//   @bckstage/core/db/schema  → tables
export const APP_NAME = "Backstage";

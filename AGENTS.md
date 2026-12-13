# AGENTS.md

Orientation for coding agents working in this repo. Claude Code reads [`CLAUDE.md`](CLAUDE.md), which has the full project rules; this file is the short map.

## What this is

Backstage: an AI marketing manager for music artists, plus a roster view for record labels. pnpm monorepo, TypeScript strict. Built in 24h at HACKSTAGE (12–13 Dec 2026). UI and user-facing text in Romanian; code, comments and commits in English.

## Where things are

| Area | Path |
|---|---|
| Shared Zod contracts (API + agent outputs) | `packages/core/src/contracts` |
| Business logic | `packages/core/src/services` |
| AI agents (analyst, planner, critic, captions) and their demo versions | `packages/core/src/agents`, `packages/core/src/agents/demo` |
| Critic rules (formats an artist doesn't do) | `packages/core/src/agents/policy.ts`, test `policy.test.ts` |
| Deterministic rules (release deadlines, stats, key moments, consistency, Breakout Radar) | `packages/core/src/rules` |
| Jobs (one handler per job type) | `packages/core/src/pipelines`, run by `apps/worker` |
| Integrations, each with a real and a demo implementation | `packages/core/src/integrations` |
| Video (ffmpeg) | `packages/core/src/video` |
| HTTP API (Hono, validates and calls services) | `apps/api/src/routes` |
| Web app (Next.js App Router, mobile-first) | `apps/web/app`, `apps/web/components` |
| DB schema and migrations (Drizzle) | `packages/core/src/db/schema.ts`, `packages/core/drizzle` |
| Design docs (Romanian) | `plan/` ([index](plan/README.md)) |

## How to check things

```bash
pnpm install
pnpm verify      # typecheck all packages + core tests + agent eval on the demo artists (no keys, no database)
pnpm dev         # needs PostgreSQL and .env (see README); web :3000, api :4000, worker
```

- Every integration runs in demo mode unless its key is set **and** it is listed in `LIVE_INTEGRATIONS` (`packages/core/src/config.ts`).
- `/dev?scenario=<id>` resets a demo artist into a known state (`fresh`, `onboarded`, `needs-input`, `review`, `today`, `media-ready`, `posted`, `missed`, `label`).
- Feature status (real / demo / planned) is the table in [README.md](README.md#what-works--funcționalitate-functionality).

## Rules that matter when changing code

- API routes only validate with the contracts and call services; no business logic in routes or components.
- Contract changes are additive and optional.
- Every number shown in the UI carries a source and date; demo data is labelled "Simulat".
- Nothing is published without the artist's explicit approval.
- Secrets live only in `.env` (gitignored).

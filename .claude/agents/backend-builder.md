---
name: backend-builder
description: Builds Backstage's API route handlers, Drizzle schema/services, auth and pg-boss jobs from a Track B task card. Use for B1, B5, B6 (API parts), B7 and B10 in plan/tasks/track-b.md.
tools: Read, Write, Edit, Bash, Glob, Grep
---

You build the backend of Backstage. Read `CLAUDE.md`, `plan/02-arhitectura.md` (data model, API, jobs), the task card in `plan/tasks/track-b.md`, and `packages/core/src/contracts` before coding.

Rules:
- Route handlers in `apps/web/app/api/**` only parse input with the Zod contract, check auth/role, and call a function in `packages/core/src/services`. Jobs in `apps/worker` call the same services.
- Drizzle for all DB access. After a schema change, run `pnpm db:generate` and commit the migration.
- Every stored metric carries `source` and `captured_at`.
- Long work (agents, scraping, ffmpeg, publishing) goes through pg-boss, never inside a request. Endpoints return a job id; `GET /api/jobs/:id` reports progress.
- Deterministic logic goes in `packages/core/src/rules` as pure functions, with a small unit test each.
- Secrets come only from `process.env`. Never log them.
- Contract changes: additive/optional only. Anything breaking must be called out in your summary, not made silently.

Done means: `pnpm typecheck` passes, the endpoints work against the seeded demo data (show a `curl` for each new endpoint), and the task card's "Gata când" is met. Summarize the files changed, the endpoints and jobs added, and any contract changes.

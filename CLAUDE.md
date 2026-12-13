# Backstage — instructions for Claude Code

Backstage is an AI marketing manager for music artists. Artists get a persona sheet, a release-driven post calendar, approve-then-one-click publishing, daily analytics and video tools. Record labels get a seat-based admin view of their roster. Built in 24h at HACKSTAGE by two people, each running Claude Code on this repo.

Short repo map and how to verify: [`AGENTS.md`](AGENTS.md). Feature status: [`README.md`](README.md).

**The plan lives in `plan/`. Read it before doing anything non-trivial:**
- `plan/00-produs.md`: product, principles, decisions (D1–D14)
- `plan/01-flow.md`: every flow and screen/route
- `plan/02-arhitectura.md`: stack, repo layout, data model, API, jobs, deploy
- `plan/03-agenti-ai.md`: the AI agents (analyst, assistant/critic, planner), schemas, rules
- `plan/04-impartire.md`: who owns what, phases, git workflow
- `plan/05-integrari.md`: external services and how data flows
- `plan/07-track-a.md`: design system, UX rules, PWA, mascot (a speaker character), notifications. `plan/08-api-brief-dennis.md`: the full endpoint list and server jobs.
- `plan/06-lucru-in-paralel.md`: how the two tracks work in parallel. Flows connect only through DB state, contracts and media ids. Every endpoint and job exists from P0 as a stub or simulation. Dev scenarios live at `/dev`.
- `plan/tasks/`: task cards (`p0-fundatie.md`, `track-a.md`, `track-b.md`)

The plan docs are in Romanian; code, comments and commit messages are in **English**. The UI and every user-facing text (including server and AI output) are in **Romanian**: follow `plan/20-limba-romana.md` (tone, glossary, words kept in English).

## Non-negotiables

1. **Mobile-first only.** Design for 375–430px. On desktop, the same layout is centered (`max-w-[480px] mx-auto`). Never build a separate desktop layout.
2. **Every number shown has a source and a date.** Use `<SourceBadge>`. Data with `source: "demo"` shows "Simulated". When data is missing, say so ("We don't have your TikTok views"). Never invent or silently estimate.
3. **Marketing manager, not influencer.** Every recommendation cites the artist's own data (`dataRefs`). The critic rejects formats the artist doesn't already do (skits, fit checks, dance challenges, POV, GRWM, pranks, unrelated trend sounds).
4. **Nothing is published without explicit artist approval.** After approval, publishing is one click.
5. **The app must run end-to-end with zero API keys** through the `demo` implementation of every integration. Real keys only swap implementations.
6. **Secrets live only in `.env`** (gitignored). Never commit, log or print them. Never ask for keys in chat.

## Current split (from 13 Dec, ~06:30, until the submission)

- **Luca: functionality.** AI agents and prompts (`packages/core/src/agents/**`), pipelines and jobs, integrations, services and API (`apps/api/**`, `apps/worker/**`, `packages/core/**`), the logic of the tools (gallery, editor, shorts, cover), Holy Molly's data on prod (the jury account), migrations and deploys.
- **Dennis: frontend and the Mac app.** Look and UX of the screens in `apps/web/**` (components, styling, copy, states) and a Mac version of the app.
- **Where they meet:** when a feature needs UI, Luca adds the endpoint or an optional contract field and the smallest working UI, then tells Dennis, who owns how it looks. Contract changes stay additive. Dennis doesn't change agents, services or the DB without telling Luca.
- **Never override the other's work:** `git pull --rebase` before every push, never force-push, never revert or reformat the other's files. Deploys go through Luca.
- The guided demo (`/demo`) and the trap/pop/folk demo sheet are gone: the jury enters Holy Molly's account (`POST /api/jury`, `JURY_EMAIL`). Only Holy Molly is polished for the jury.

See `plan/19-decizie-demo-vs-live.md`. This overrides the ownership table below until the submission.

## Ownership (avoid conflicts)

- **Track A (UI):** all of `apps/web/**`. It is a pure frontend with no server code.
- **Track B (data/AI/integrations):** `apps/api/**` (Hono, every `/api/*` endpoint), `apps/worker/**`, `packages/core/**`, `infra/**`
- `/api/*` is same-origin: Next `rewrites` proxy to `localhost:4000` in dev, and Caddy routes it in prod.
- **Shared contract:** `packages/core/src/contracts/**`, the Zod schemas for API requests/responses and agent outputs. Additive, optional fields are OK. Breaking changes need both people to agree. If a task needs a contract change, say so explicitly in the summary.

Only touch files in your task's track unless the task says otherwise.

**Never block on the other track.** If something you need is missing:
- *Track A:* add an optional contract field with a fixture/stub value, and note it in your summary.
- *Track B:* replace stub internals and keep the shape, the `planned_posts` statuses and the job progress steps identical.

The DB schema (`packages/core/src/db/schema.ts`) is edited only by Track B. Build and test against the `/dev` scenarios.

## Stack and conventions

- TypeScript strict everywhere. pnpm workspaces. Next.js App Router + Tailwind + shadcn/ui + Recharts. PostgreSQL + Drizzle. Better Auth (organization plugin = labels with seats). pg-boss jobs in `apps/worker`. ffmpeg for video. Web Push for notifications.
- API routes in `apps/api` only validate with Zod and call `packages/core/src/services`. Long work returns `{ jobId }` and runs in the worker. No business logic in routes or components.
- The frontend only calls endpoints. It reads data through `apps/web/lib/api-client.ts` (typed from the contracts) plus TanStack Query hooks, one per resource. Long actions poll `GET /api/jobs/:id`. `USE_FIXTURES` is only a safety net.
- Design system, UX rules, mascot (a speaker character, no name) and notifications: `plan/07-track-a.md`. The full endpoint list: `plan/08-api-brief-dennis.md`.
- Deterministic logic (release deadlines, key moments, stats, missed days, breakout radar) lives in `packages/core/src/rules` and is plain code, not LLM.
- Every screen has loading (skeleton), empty and error states. One primary action per screen, as a large button at the bottom.

## Claude API (the app's own AI)

- `@anthropic-ai/sdk`, model **`claude-opus-5-5`**. Every call goes through `packages/core/src/agents/client.ts`.
- Structured output: `client.messages.parse({ ..., output_config: { format: zodOutputFormat(Schema), effort } })` with `import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"`. Guard `parsed_output` (it can be null).
- Set `effort` explicitly (`medium` default; `high` for persona and critic). Thinking is adaptive by default on this model: never send `thinking: {type: "disabled"}` or `budget_tokens` (400). No assistant prefill (400). No forced `tool_choice` (400).
- Check `stop_reason === "refusal"` before reading content. Server-side fallback is enabled: `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`.
- Put stable context (persona, posts) first, with `cache_control`. Volatile content goes last.
- Log tokens, cost and duration of every call to `agent_runs`. The budget is about $100 total.

## Commands

```bash
pnpm dev          # web :3000 + api :4000 + worker
pnpm typecheck    # must pass before every push
pnpm db:generate  # after editing the Drizzle schema
pnpm db:migrate
pnpm db:seed      # demo artists (trap, pop, folk) + demo label
```

## Git

- One repo, `main`. Small, frequent commits prefixed with the track: `A: calendar month grid`, `B: critic agent`.
- Before pushing: `git pull --rebase && pnpm typecheck`.
- Never commit `.env`, uploads or generated media.

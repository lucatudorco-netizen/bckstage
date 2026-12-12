# Backstage

AI marketing manager for music artists, with a seat-based view for record labels. Built at HACKSTAGE (24h).

- Artists get a persona sheet built from what they actually post, a release-driven calendar, post ideas that fit them (checked by an AI critic), approve-then-one-click publishing, daily analytics and video tools.
- Labels get their roster, consistency tracking and a Breakout Radar.

## Plan

Everything about what we build and who builds it is in [`plan/`](plan/):

| File | What |
|---|---|
| [00-produs.md](plan/00-produs.md) | Product, principles, decisions |
| [01-flow.md](plan/01-flow.md) | Flows and screens |
| [02-arhitectura.md](plan/02-arhitectura.md) | Stack, data model, API, jobs, deploy |
| [03-agenti-ai.md](plan/03-agenti-ai.md) | AI agents and schemas |
| [04-impartire.md](plan/04-impartire.md) | Who builds what, phases, git workflow |
| [05-integrari.md](plan/05-integrari.md) | External services |
| [06-lucru-in-paralel.md](plan/06-lucru-in-paralel.md) | How the two tracks work in parallel without blocking |
| [07-track-a.md](plan/07-track-a.md) | Track A: design system, UX rules, deploy and PWA, mascot and notifications |
| [08-api-brief-dennis.md](plan/08-api-brief-dennis.md) | Endpoint list and server automations (brief for Track B) |
| [tasks/](plan/tasks/) | Task cards: P0, Track A, Track B |

Claude Code instructions are in [`CLAUDE.md`](CLAUDE.md). Subagents are in [`.claude/agents/`](.claude/agents/).

## Run it locally

You need Node 22.12+ (24 recommended), pnpm, PostgreSQL 16 and ffmpeg. Full first-time steps are in [plan/02-arhitectura.md](plan/02-arhitectura.md#setup-local-o-singură-dată-pe-fiecare-laptop).

```bash
cp .env.example .env      # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm install
pnpm db:migrate
pnpm db:seed              # demo label + trap, pop and folk artists
pnpm dev                  # web :3000, api :4000, worker
```

Open http://localhost:3000 and use **Try demo**. The scenario buttons on `/dev` reset a demo artist into a known state (`POST /api/dev/scenario/:id`): `fresh`, `onboarded`, `needs-input`, `review`, `today`, `media-ready`, `posted`, `missed`, `label`.

**No API keys needed.** Every integration (Claude, Zernio, ScrapeCreators, Apify, YouTube, Higgsfield, fal) has a demo implementation that is used by default. A real key alone does not switch anything on: the integration must also be listed in `LIVE_INTEGRATIONS`, because real calls cost credits. `BCKSTAGE_FORCE_DEMO=1` forces demo everywhere.

## How the backend fits together

| Piece | Where | What it does |
|---|---|---|
| API | `apps/api` (Hono) | Validates requests with the Zod contracts and calls services. Long work returns `{ jobId }`. |
| Services | `packages/core/src/services` | All business logic the API uses. |
| Worker | `apps/worker` (pg-boss) | Runs jobs from the queue, plus crons: `analytics.daily` at 06:00 and `reminders.tick` every 15 min (Europe/Bucharest). |
| Pipelines | `packages/core/src/pipelines` | One handler per job type. Progress goes to the `jobs` table; the UI polls `GET /api/jobs/:id`. |
| Agents | `packages/core/src/agents` | Claude (`claude-opus-5-5`) analyst, assistant, planner and critic, each with a deterministic demo version. Every call is logged to `agent_runs`. |
| Integrations | `packages/core/src/integrations` | Posting/connect/analytics (Zernio), social data, Spotify listeners, cover images, Web Push. |
| Rules | `packages/core/src/rules` | Plain code: release deadlines, stats, best slots, key moments, missed days, Breakout Radar. |
| Video | `packages/core/src/video` | ffmpeg: probe, keyframes, auto shorts, 9:16 render with text, demo covers. |

## Deploy

`infra/` has the Docker setup for the Hetzner server: `docker-compose.yml` (postgres, api, worker, web; web on `127.0.0.1:3100`, api on `127.0.0.1:4100`), `Dockerfile`, `deploy.sh` and [`proxy-snippets.md`](infra/proxy-snippets.md) for the existing reverse proxy. On the server, with `.env` in the repo root:

```bash
./infra/deploy.sh --seed
```

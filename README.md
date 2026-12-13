# Backstage

**An AI marketing manager for music artists who have no team.** It learns how an artist actually posts, turns a release date into a calendar of post ideas the artist approves or rejects, publishes approved posts in one tap, and shows a record label how its whole roster is doing.

*Pe românește: managerul de marketing AI al artistului fără echipă. Construit în 24h la HACKSTAGE (12–13 dec. 2026), provocarea 02 · Tools for Artists & Talents.*

**Live:** [bck.atlas-scales.ro](https://bck.atlas-scales.ro) → **Intră ca juriu** (no account needed): Holy Molly's account (Global Records), analysed from her public TikTok, Instagram and YouTube posts. Publishing is simulated in this account.
**Proof it runs:** `pnpm install && pnpm verify` (typecheck, tests, agent eval; no API keys, no database)

| Azi (today) | Approving a plan | Statistici | Calendar |
|---|---|---|---|
| ![Today screen: tonight's post with the reason it fits the artist, one button to add the video, weekly numbers](docs/screenshots/home.png) | ![Approval card: one post idea, its day and caption, Approve or No, and a link to the 3 ideas the critic cut](docs/screenshots/review.png) | ![Statistics: growth chart per platform, and posts that beat the artist's usual views, shown as two bars](docs/screenshots/analytics.png) | ![Release calendar with published, planned, deadline and key-moment markers](docs/screenshots/calendar.png) |

## Why it matters · Impact

- 106,000 new tracks are uploaded every day and 88% never reach 1,000 plays; 74.8% of musicians feel pressure to make video, 61% say it hurts their mental health. Sources and notes: [`plan/09-research.md`](plan/09-research.md).
- Artists starting out have no marketing manager. A label's marketing team can follow only a handful of artists closely; small artists stop promoting a song after a few days.
- Backstage gives each artist a manager that plans, explains and remembers, and gives the label one screen for the whole roster ([`apps/api/src/routes/label.ts`](apps/api/src/routes/label.ts), [`packages/core/src/rules/consistency.ts`](packages/core/src/rules/consistency.ts), [`packages/core/src/rules/breakoutRadar.ts`](packages/core/src/rules/breakoutRadar.ts)).

## What works · Funcționalitate (Functionality)

The whole loop is built: **connect accounts → profile built from the artist's own posts → plan for a release → approve / reject each idea → publish → daily stats**. It runs end to end locally and in demo mode. On the live site, account connection, profiles and plans run with real keys; publishing through Zernio is built, but no real post has been published yet.

| Feature | Status | Where |
|---|---|---|
| Artist profile from their own posts (voice, formats, best posts, missing data) | Real (Claude) + demo version | [`packages/core/src/agents/analyst.ts`](packages/core/src/agents/analyst.ts) |
| Plan for a release: ideas → planner → critic | Real (Claude) + demo version | [`planner.ts`](packages/core/src/agents/planner.ts), [`critic.ts`](packages/core/src/agents/critic.ts) |
| Release deadlines from 28 days before to 7 days after release (distributor, pre-save, Spotify pitch, Canvas, posts at +3 and +7 days) | Plain code, deterministic | [`packages/core/src/rules/releaseDeadlines.ts`](packages/core/src/rules/releaseDeadlines.ts#L17) |
| Approve / reject, one-tap publishing, nothing posts without approval | Built; posting via Zernio when enabled (account connection and webhook tested live, no real post yet), simulated for demo artists | [`services/plannedPosts.ts`](packages/core/src/services/plannedPosts.ts#L89), [`pipelines/postPublish.ts`](packages/core/src/pipelines/postPublish.ts) |
| Captions written in the artist's voice from video keyframes | Real (Claude + ffmpeg) + demo version | [`planner.ts`](packages/core/src/agents/planner.ts#L73), [`video/frames.ts`](packages/core/src/video/frames.ts) |
| Video tools: auto shorts from a long video, 9:16 editor, AI covers (labelled) | Real (ffmpeg; covers via Higgsfield/fal when enabled) | [`packages/core/src/video`](packages/core/src/video), [`pipelines/refreshGenerate.ts`](packages/core/src/pipelines/refreshGenerate.ts) |
| Statistics, growth vs the artist's own usual, Breakout Radar | Plain code; demo artists use simulated data, shown as **Simulat** | [`packages/core/src/rules`](packages/core/src/rules) |
| Label view: roster, consistency, invites with seats | Real | [`apps/api/src/routes/label.ts`](apps/api/src/routes/label.ts) |
| Reminders and Web Push | Real (worker cron every 15 min) | [`pipelines/remindersTick.ts`](packages/core/src/pipelines/remindersTick.ts) |
| Label pushes a campaign straight into an artist's calendar | Planned, not built | [`plan/13-sinteza.md`](plan/13-sinteza.md) |
| Spotify for Artists data, public TikTok posting before TikTok's audit | Not possible yet (no API / audit pending); the app says so | [`plan/05-integrari.md`](plan/05-integrari.md) |

Every integration (Claude, Zernio, ScrapeCreators, Apify, YouTube, Higgsfield, fal, Web Push) has a real and a demo implementation behind one interface ([`packages/core/src/integrations/index.ts`](packages/core/src/integrations/index.ts)). A real key alone switches nothing on; the integration must also be listed in `LIVE_INTEGRATIONS` ([`config.ts`](packages/core/src/config.ts#L24)), because real calls cost money.

## What makes it different · Originalitate (Originality)

1. **A critic that says no.** Most AI tools suggest dance challenges and skits to everyone. A second agent rejects any idea in a format the artist doesn't already do (skits, fit checks, POV, GRWM, pranks, unrelated trend sounds), unless the artist's own content shows they do it. Rules: [`agents/policy.ts`](packages/core/src/agents/policy.ts#L38), tested in [`policy.test.ts`](packages/core/src/agents/policy.test.ts). Rejected ideas are shown to the artist with the reason.
2. **Every idea cites the artist's own data.** Ideas carry `dataRefs` (which post, which number, which source and date) by contract ([`contracts/common.ts`](packages/core/src/contracts/common.ts#L35)). Every number in the UI shows its source; demo data says **Simulat**; missing data is stated, never estimated.
3. **The calendar starts from the release, not from trends.** Deadlines and key moments are deterministic code, not LLM output ([`rules/releaseDeadlines.ts`](packages/core/src/rules/releaseDeadlines.ts), [`rules/keyMoments.ts`](packages/core/src/rules/keyMoments.ts)).
4. **Artist and label in one system.** The artist's consistency and breakout signals flow to the label's roster view.

## Who would use it tomorrow · Aplicabilitate (Applicability)

- **Runs with zero API keys** (`pnpm dev`), so anyone can try it; real keys only swap implementations.
- **Cost is measured:** every Claude call logs tokens, cost and duration to `agent_runs` ([`agents/client.ts`](packages/core/src/agents/client.ts#L133)). A plan costs about $1–2, a profile about $0.40.
- **Deployable:** Docker Compose for Postgres, API, worker and web ([`infra/`](infra/)), live at the link above.
- **Business model:** subscription for artists, per-seat plans for labels (Better Auth organizations).

## How we built it with AI · (Re)think how we work

Two people, 24 hours, each running Claude Code on this repo:

- The plan came first: product, flows, architecture, agents, and how two tracks work in parallel without blocking ([`plan/`](plan/)).
- The tracks met only through shared Zod contracts ([`packages/core/src/contracts`](packages/core/src/contracts)) and dev scenarios that reset the app into any state (`/dev?scenario=…`).
- Specialised subagents for UI, API, AI agents, integrations and video ([`.claude/agents/`](.claude/agents/)), with project rules in [`CLAUDE.md`](CLAUDE.md).

**Built with:** TypeScript, Next.js 16, Tailwind, Recharts, three.js, Hono, PostgreSQL, Drizzle, pg-boss, Better Auth, Zod, ffmpeg, yt-dlp; Claude Opus 5.5 (the app's agents); Zernio, ScrapeCreators, Apify, YouTube Data API, Higgsfield, fal, Web Push.
**AI usage:** almost all code, copy and docs were written with Claude Code under our direction. In the app, Claude writes profiles, ideas, plans, critiques and captions; generated images are labelled as AI-generated.

## Run it

Node 22.12+, pnpm, PostgreSQL 16, ffmpeg. First-time setup: [plan/02-arhitectura.md](plan/02-arhitectura.md#setup-local-o-singură-dată-pe-fiecare-laptop).

```bash
pnpm install
pnpm verify               # typecheck + tests + agent eval, no keys, no database
cp .env.example .env      # set BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm db:migrate && pnpm db:seed
pnpm dev                  # web :3000, api :4000, worker
```

Open http://localhost:3000 → **Intră ca juriu** (opens the account set by `JURY_EMAIL`; create it first by signing up and running the analysis). `/dev` resets a demo artist into a known state: `fresh`, `onboarded`, `needs-input`, `review`, `today`, `media-ready`, `posted`, `missed`, `label`.

## How the code fits together

| Piece | Where | What it does |
|---|---|---|
| Contracts | `packages/core/src/contracts` | Zod schemas for every request, response and agent output. |
| API | `apps/api` (Hono) | Validates with the contracts and calls services. Long work returns `{ jobId }`. |
| Services | `packages/core/src/services` | All business logic. |
| Agents | `packages/core/src/agents` | Claude analyst, planner, critic and caption writer, each with a deterministic demo version. |
| Rules | `packages/core/src/rules` | Plain code: release deadlines, stats, key moments, missed days, consistency, Breakout Radar. |
| Worker | `apps/worker` (pg-boss) | Jobs and crons: daily analytics at 06:00, reminders every 15 min. |
| Pipelines | `packages/core/src/pipelines` | One handler per job; the UI polls `GET /api/jobs/:id`. |
| Integrations | `packages/core/src/integrations` | Posting, social data, Spotify listeners, images, Web Push. |
| Video | `packages/core/src/video` | ffmpeg: probe, keyframes, auto shorts, 9:16 render with text. |
| Web | `apps/web` | Mobile-first Next.js app, Romanian UI. |

Deploy: `./infra/deploy.sh` on the server (see [`infra/`](infra/)). Design docs (written before and during the build, in Romanian): [`plan/`](plan/README.md).

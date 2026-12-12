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

## Setup

Code arrives with P0. Setup steps are in [plan/02-arhitectura.md](plan/02-arhitectura.md#setup-local-o-singură-dată-pe-fiecare-laptop).

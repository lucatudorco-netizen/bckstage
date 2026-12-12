# 02 — Arhitectura

## Stack

| Strat | Alegere | De ce |
|---|---|---|
| Limbaj | **TypeScript** peste tot | O singură limbă pentru amândoi; tipurile din `packages/core` sunt contractul dintre front și back |
| Package manager | **pnpm workspaces** | Monorepo simplu, fără Turborepo (nu merită pentru 24h) |
| Frontend | **Next.js (App Router)** + **Tailwind** + **shadcn/ui** + **TanStack Query** (`apps/web`) | Același cod pentru telefon, desktop și PWA. Nu conține cod de server |
| API | **Hono** pe Node (`apps/api`, portul 4000) | Separat de frontend, deținut de Track B. Același domeniu prin proxy: `rewrites` din Next în dev, Caddy în producție |
| Grafice | **Recharts** | Stats, creștere, radar |
| Calendar | Componentă proprie, mobile-first (grilă lunară + listă) | FullCalendar e greu pe telefon. O grilă simplă se face în 1-2h |
| DB | **PostgreSQL 16** + **Drizzle ORM** | Tabele JSONB pentru ce scot agenții, migrații simple |
| Auth | **Better Auth**, cu plugin-ul de organizații | Organizații, membri, invitații și roluri: exact modelul cu locuri al casei de discuri |
| Job-uri | **pg-boss** (coadă peste Postgres) | Fără Redis. Cron + retry + job-uri lungi (agenți, ffmpeg, scraping) |
| Worker | proces Node separat: `apps/worker` | Job-urile lungi nu blochează aplicația web |
| AI | **@anthropic-ai/sdk**, model **`claude-opus-5-5`**, structured outputs (`messages.parse` + `zodOutputFormat`) | JSON validat cu Zod. Detalii în `03-agenti-ai.md` |
| Video | **ffmpeg** (8.x local, instalat în imaginea Docker) | Auto shorts, trim, crop, text |
| Push | **Web Push** (VAPID) + service worker | Notificările mascotei. Pe iOS merg doar cu PWA instalat |
| Stocare fișiere | disc local pe server (`UPLOAD_DIR`), în spatele unei interfețe `storage` | Mai târziu se poate muta pe Hetzner Object Storage (S3) fără alte schimbări |
| Deploy | **Hetzner VM** + **Docker Compose** (postgres, web, worker, caddy) | Caddy face HTTPS automat (necesar pentru PWA, push și OAuth) |

## Structura repo-ului

```
bckstage/
├── apps/
│   ├── api/                      # Hono — toate endpoint-urile /api/* (Track B)
│   ├── web/                      # Next.js — doar UI (Track A)
│   │   ├── app/
│   │   │   ├── (marketing)/      # landing, demo picker
│   │   │   ├── (auth)/           # login, signup, invite
│   │   │   ├── (app)/            # artist: home, calendar, timeline, post, tools, analytics, profile
│   │   │   ├── (label)/          # label admin
│   │   │   └── dev/              # scenariile de dezvoltare
│   │   ├── components/           # ui/ (shadcn), app/ (componentele noastre)
│   │   ├── lib/api-client.ts     # client tipizat peste contracte
│   │   └── public/               # manifest, icons, sw.js
│   └── worker/                   # pg-boss: agenți, scraping, ffmpeg, cron, publicare
├── packages/
│   └── core/
│       ├── src/contracts/        # Zod: request/response API + output-urile agenților  ← CONTRACTUL
│       ├── src/db/               # Drizzle schema, migrații, seed
│       ├── src/fixtures/         # cei 3 artiști demo + casa demo
│       ├── src/agents/           # prompturi + apeluri Claude (analyst, assistant, planner, critic)
│       ├── src/integrations/     # posting, scraping, chartmetric, youtube, covers, push
│       ├── src/rules/            # termenele lansării, momentele de nerefuzat, radar (cod determinist)
│       └── src/services/         # logica folosită de apps/api și apps/worker
├── infra/                        # docker-compose.yml, Caddyfile, Dockerfile-uri, deploy.sh
├── plan/                         # planul acesta
├── .claude/agents/               # subagenții Claude Code pentru construcție
└── CLAUDE.md
```

## Modelul de date (Drizzle)

Fiecare rând cu o cifră are `source` (`tiktok_scrape | instagram_scrape | instagram_api | youtube_api | chartmetric | posting_provider | screenshot | manual | demo`) și `captured_at`.

| Tabel | Câmpuri cheie |
|---|---|
| `user`, `session`, `account`, `organization`, `member`, `invitation` | Gestionate de Better Auth. `organization` = casa de discuri, cu `seats` |
| `artists` | `id, user_id?, org_id?, name, genre, city, country, spotify_artist_id?, handles jsonb, onboarding_answers jsonb, is_demo` |
| `social_accounts` | `artist_id, platform, handle, connection (provider/manual), provider_profile_id?, status` |
| `posts` | `artist_id, platform, external_id, url, caption, cover_url, posted_at, views, likes, comments, shares, sound?, source, captured_at` |
| `metric_snapshots` | `artist_id, platform, metric (followers/monthly_listeners/streams/views_7d...), subject? (track), value, source, captured_at` |
| `releases` | `artist_id, title, type, release_date, status, cover_media_id?` |
| `personas` | `artist_id, version, sheet jsonb (PersonaSheet), data_gaps jsonb, created_at` |
| `preferences` | `artist_id, kind (rejected_format/liked_format/note), value, source_post_id?` (ce învață aplicația din respingeri) |
| `goals` | `artist_id, title, metric, target, subject?, deadline, status` |
| `timelines` | `artist_id, type, goal_id?, release_id?, period_start, period_end, posts_count, answers jsonb, brief jsonb, status (draft/generating/needs_input/review/active)` |
| `pipeline_questions` | `timeline_id, question, options?, answer?, asked_at, answered_at` (pop-up-urile din loading) |
| `planned_posts` | `timeline_id?, artist_id, date, time?, platforms[], format, title, script, caption, hashtags[], why (text + data_refs jsonb), kind (content/deadline/key_moment), critic_verdict, critic_reason, status, reject_reason?, media_id?` |
| `media` | `artist_id, planned_post_id?, kind (raw/edited/short/cover), path, mime, duration, width, height, parent_media_id?` |
| `edit_jobs` | `media_id, type (auto_shorts/trim_crop_text/ai_effects), params jsonb, status, output_media_ids[], error?` |
| `publish_jobs` | `planned_post_id, platform, provider, status, external_post_id?, url?, error?` |
| `notifications` | `artist_id, type, title, body, due_at, sent_at?, read_at?, planned_post_id?` |
| `push_subscriptions` | `user_id, endpoint, keys jsonb` |
| `trends` | `platform, kind (sound/hashtag/breakout_artist), name, data jsonb, genre?, source, captured_at` |
| `agent_runs` | `agent, artist_id?, timeline_id?, input jsonb, output jsonb, input_tokens, output_tokens, cost_usd, duration_ms, created_at` (debug + cost) |

`status` pentru `planned_posts`: `proposed → rejected_by_critic | pending_artist → approved | rejected → media_ready → publishing → posted | missed`.

## API (`apps/api`, Hono, toate validate cu Zod din `contracts/`)

> Lista completă și actuală e în `plan/08-api-brief-dennis.md`. Lista de mai jos e versiunea inițială.

```
POST /api/demo/:persona                  → creează o sesiune demo (trap|pop|folk|label)
GET  /api/me                             → user + artist + rol

POST /api/onboarding/accounts            → conturi/handle-uri
POST /api/onboarding/analyze             → pornește persona.build → {jobId}
POST /api/onboarding/answers             → răspunsurile la întrebări
GET  /api/artist/profile                 → persona + date lipsă
PATCH /api/artist/profile                → editări făcute de artist

GET  /api/home                           → stats(3) + goal + week + today
GET  /api/calendar?from&to               → planned_posts + deadlines + key moments
POST /api/timelines                      → {type, goal, period, postsCount, releaseDate?} → pornește timeline.generate
GET  /api/timelines/:id                  → status + progres + întrebările deschise
POST /api/timelines/:id/answers          → răspunsurile la pop-up-uri → reia pipeline-ul
POST /api/planned-posts/:id/decision     → {approve | reject, reason}

POST /api/media                          → upload (multipart) → media
POST /api/planned-posts/:id/caption      → descriere + hashtag-uri generate
POST /api/planned-posts/:id/publish      → publish_jobs pe platforme
GET  /api/planned-posts/:id              → statusul publicării

POST /api/tools/shorts                   → {mediaId} → edit_job
POST /api/tools/edit                     → {mediaId, trim, crop, text} → edit_job
POST /api/tools/cover                    → {releaseId, prompt?} → 4 imagini
GET  /api/jobs/:id                       → status pentru orice job (polling la 2s)

GET  /api/analytics                      → creștere, ce a mers, breakouts, trenduri, recomandarea zilei
POST /api/push/subscribe

GET  /api/label/roster                   → artiști + metrici + radar
GET  /api/label/artists/:id
POST /api/label/invites                  → {email?} → link
```

**Regula pentru Track A:** dacă un endpoint nu e gata, UI-ul folosește fixture-urile din `packages/core/src/fixtures`, prin același tip din contract. Nimeni nu așteaptă după nimeni.

## Job-uri (pg-boss, în `apps/worker`)

| Coadă | Când | Ce face |
|---|---|---|
| `persona.build` | onboarding | ingest (scraping/API) → Agent 1 → Agent 2 → `personas` |
| `timeline.generate` | wizard | Agent 2 → 1 → 3 → critic. Se poate opri în `needs_input` |
| `scrape.artist` | onboarding + zilnic | postări și metrici pentru un artist |
| `analytics.daily` | cron 06:00 Europe/Bucharest | snapshots, trenduri, breakouts, recomandarea zilei, radar |
| `reminders.tick` | cron la 15 minute | creează sau trimite notificările (ziua de postare, ratări, termene) |
| `caption.generate` | după upload | Agent 3 (în modul descriere) + critic |
| `video.edit` | Tools | ffmpeg (shorts / trim-crop-text) |
| `post.publish` | publish | serviciul de postare, un job pe platformă |
| `cover.generate` | Tools | API-ul de imagini |

## Deploy (Hetzner)

- **Unde:** `bck.atlas-scales.ro`, pe **serverul Hetzner Atlas Scales** care există deja. DNS: `A` pentru `bck` → IP-ul serverului.
- `infra/docker-compose.yml` conține `postgres`, `api` (Hono), `web` (next start) și `worker`. Volumele sunt `pgdata` și `uploads`.
  - `web` și `api` sunt expuse doar pe localhost: `127.0.0.1:3100` și `127.0.0.1:4100`.
  - Postgres-ul nostru e separat de orice altă bază de pe server și nu expune niciun port.
- **Proxy:** serverul e comun, deci folosim reverse proxy-ul care rulează deja pe 80/443. Adăugăm un site pentru `bck.atlas-scales.ro`: `/api/*` → `:4100`, restul → `:3100`, upload de până la 500 MB. Blocurile gata de lipit sunt în `infra/proxy-snippets.md`. Caddy-ul din compose e opțional (profilul `caddy`), doar pentru un server gol.
- `infra/deploy.sh`: `git pull && docker compose up -d --build` + migrațiile. Deploy-ul automat din `main` îl face un GitHub Action prin SSH (B10).

## Setup local (o singură dată pe fiecare laptop)

```bash
corepack enable pnpm          # dacă `pnpm -v` dă eroare, asta îl repară
brew install postgresql@16 && brew services start postgresql@16
pnpm install
cp .env.example .env          # completează cheile
pnpm db:migrate && pnpm db:seed
pnpm dev                      # web :3000 + api :4000 + worker
```

## Variabile de mediu

Lista completă e în `.env.example`. Cheile nu ajung niciodată în git sau în chat.

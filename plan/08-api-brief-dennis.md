# 08 — Brief pentru Dennis: API-ul și automatizările

Salut, Dennis. Aici e tot ce are nevoie frontend-ul de la backend. Tu construiești endpoint-urile și rulezi pe server toate automatizările. Frontend-ul doar apelează endpoint-urile și afișează ce primește.

## Cum e împărțit

- **Tu deții:** `apps/api` (Hono, portul 4000), `apps/worker` (pg-boss), `packages/core` (în afară de `contracts/`, care e comun) și `infra/`.
- **Noi deținem:** `apps/web` (Next.js), care nu conține niciun cod de server.
- **Același domeniu:**
  - în dev, Next face proxy pe `/api/*` spre `localhost:4000`;
  - în producție, Caddy trimite `/api/*` la containerul `api`.

  Deci cookie-urile de sesiune merg fără CORS.
- **P0 îl faci tu, primul** (`plan/tasks/p0-fundatie.md`). Ce trebuie să conțină:
  - toate endpoint-urile de mai jos există ca stub-uri care răspund cu forma corectă, din datele de seed;
  - toate job-urile au handler-e simulate.

  Tu **înlocuiești interiorul**. Forma răspunsurilor, statusurile și pașii job-urilor rămân identice, ca frontend-ul să meargă fără nicio schimbare.

## Convenții (pentru toate endpoint-urile)

- JSON camelCase, datele în ISO 8601. Validare Zod cu schemele din `packages/core/src/contracts/api.ts`, la intrare și la ieșire.
- **Cifrele** vin mereu ca `Metric { value, delta7d?, source, capturedAt }`. `source` ∈ `tiktok_scrape | instagram_scrape | posting_provider | youtube_api | spotify_scrape | screenshot | manual | demo`.
- **Erorile:** `{ error: { code, message } }`, cu status HTTP corect (400 validare, 401 fără sesiune, 403 rol greșit, 404, 409 conflict de status, 500). `message` trebuie să fie afișabil utilizatorului.
- **Auth:** cookie de sesiune. Middleware-ul pune pe request `artist` (pentru rutele de artist) sau `org` (pentru rutele `/api/label/*`, doar rolul de admin).
- **Munca lungă nu se face niciodată în request.** Endpoint-ul creează un rând în `jobs`, pune job-ul în pg-boss și răspunde imediat cu `{ jobId }`. Frontend-ul face polling la `GET /api/jobs/:id`.
- **Job-ul** arată așa: `{ id, type, status: queued|running|needs_input|done|failed, steps: [{ key, label, status }], progress: 0-100, result?, error? }`. Etichetele pașilor apar direct în UI, deci scrie-le pentru artist. Exemplu: „Reading your 34 TikTok posts”.
- **Statusul unei postări planificate** urmează diagrama din `plan/06-lucru-in-paralel.md`. Fără statusuri noi fără să ne anunțăm.

## Endpoint-urile, pe ecrane

### Demo, sesiune, dev

| Metodă și cale | Ce face | Răspunsul |
|---|---|---|
| `POST /api/demo/:persona` | `trap\|pop\|folk\|label`, setează sesiunea demo | `{ redirectTo }` |
| `GET /api/me` | userul, artistul sau casa, rolul | `Me` |
| `POST /api/dev/scenario/:id` | resetează datele demo în scenariul cerut (doar dev/demo) | `{ ok, redirectTo }` |
| `GET /api/health` | health check | `{ ok }` |

Auth-ul real (Better Auth: signup, login, invitații) vine în B1. Rutele demo rămân, pentru prezentare.

### Onboarding

| Metodă și cale | Ce face | Răspunsul |
|---|---|---|
| `GET /api/onboarding/connect-url?platform=` | URL-ul de conectare Zernio, cu `redirect_url` înapoi la noi | `{ url }` |
| `POST /api/onboarding/accounts` | conturile conectate și handle-urile introduse manual | `SocialAccount[]` |
| `POST /api/onboarding/analyze` | pornește `persona.build` | `{ jobId }` |
| `POST /api/onboarding/answers` | răspunsurile la cele 4-5 întrebări | `{ ok }` |
| `GET /api/artist/profile` | rider-ul (PersonaSheet), datele lipsă, preferințele învățate | `Profile` |
| `PATCH /api/artist/profile` | editări făcute de artist pe rider | `Profile` |

### Home și Calendar

Citirile trebuie să fie **rapide**: calculează dinainte, în job-uri, nu în request.

| Metodă și cale | Răspunsul |
|---|---|
| `GET /api/home` | `{ greeting, mascotMessage, stats: [Metric×3 + label], goal, week: Day[], today: PlannedPost \| null, next: PlannedPost \| null, recommendation }` |
| `GET /api/calendar?from&to` | `{ items: CalendarItem[] }`. `kind` ∈ `post\|deadline\|key_moment\|missed` |
| `POST /api/planned-posts/:id/reschedule` | `{ date }` → `PlannedPost` (pentru „Move to tomorrow”) |

### Content planner (timeline)

| Metodă și cale | Ce face | Răspunsul |
|---|---|---|
| `POST /api/timelines` | `{ type, goal, periodStart, periodEnd, postsCount, releaseDate? }`, pornește `timeline.generate` | `{ timelineId, jobId }` |
| `GET /api/timelines/:id` | statusul, întrebările deschise, postările (`pending_artist` + `rejected_by_critic`, cu motivul) | `Timeline` |
| `POST /api/timelines/:id/answers` | răspunsurile la pop-up, reia pipeline-ul de la planner | `{ jobId }` |
| `POST /api/planned-posts/:id/decision` | `{ decision: approve\|reject, reason? }`. Reject → `preferences` | `PlannedPost` |
| `POST /api/timelines/:id/accept-all` | aprobă tot ce a rămas | `Timeline` |

### Daily: postarea de azi

| Metodă și cale | Ce face | Răspunsul |
|---|---|---|
| `GET /api/planned-posts/:id` | detalii + media + statusul publicării pe platforme | `PlannedPost` |
| `POST /api/media` | upload multipart (video sau imagine), opțional `plannedPostId` | `Media` |
| `GET /api/media/:id/file` | stream-ul fișierului | binar |
| `POST /api/planned-posts/:id/caption` | pornește `caption.generate` (descriere + hashtag-uri + critic) | `{ jobId }` |
| `PATCH /api/planned-posts/:id` | editări: descriere, hashtag-uri, platforme, media | `PlannedPost` |
| `POST /api/planned-posts/:id/publish` | doar din `media_ready` (409 altfel), pornește `post.publish` | `{ jobId }` |

### Tools

| Metodă și cale | Ce face | Răspunsul |
|---|---|---|
| `POST /api/tools/shorts` | `{ mediaId }` → 3-5 clipuri verticale | `{ jobId }` (`result.mediaIds`) |
| `POST /api/tools/edit` | `{ mediaId, trim: {start, end}, crop: {x}, text?: {value, position, preset}, plannedPostId? }` | `{ jobId }` (`result.mediaId`) |
| `POST /api/tools/cover` | `{ releaseId, mood[] }` → 4 variante | `{ jobId }` (`result.mediaIds`) |
| `GET /api/media?kind=` | librăria media a artistului | `Media[]` |

### Analytics

Totul e **pre-calculat de cron-ul de dimineață**. Endpoint-ul doar citește.

| Metodă și cale | Răspunsul |
|---|---|
| `GET /api/analytics` | `{ updatedAt, growth: Series[] per platformă, goalProgress, whatWorked: [{post, multiple, why}], consistency: {planned, posted, missed}, breakouts: Trend[], trends: [{trend, fitsBecause}], recommendations: Recommendation[] }` |

### Notificări

| Metodă și cale | Ce face |
|---|---|
| `GET /api/notifications` | inbox-ul (ultimele 30), cu `deepLink` |
| `POST /api/notifications/:id/read` | marchează ca citită |
| `POST /api/push/subscribe` | `{ endpoint, keys }` |
| `GET/PATCH /api/notifications/settings` | tipurile oprite, orele de liniște |

### Casa de discuri (doar admin)

| Metodă și cale | Răspunsul |
|---|---|
| `GET /api/label/roster` | `{ org: { name, seats, used }, radar: [{artist, acceleration, series}], artists: [{artist, stats, consistency, goal, trend}] }` |
| `GET /api/label/artists/:id` | aceeași vedere ca a artistului, read-only: stats, calendar, obiective, postări |
| `POST /api/label/invites` | `{ email? }` → `{ url }` |
| `GET /api/label/invites` | invitațiile trimise și statusul lor |

## Automatizările de pe server (`apps/worker`)

| Job | Când | Ce face |
|---|---|---|
| `persona.build` | onboarding | ingest (Zernio / ScrapeCreators / YouTube / Spotify) → statistici calculate în cod → Agent 1 → Agent 2 → `personas` |
| `timeline.generate` | wizard | Agent 2 → Agent 1 → Agent 3 → critic. Se oprește în `needs_input` când planner-ul are întrebări |
| `caption.generate` | după upload | frame-uri cheie (ffmpeg) → Agent 3 în modul descriere → critic |
| `video.edit` | Tools | ffmpeg: shorts sau trim/crop/text |
| `cover.generate` | Tools | Higgsfield (fallback fal) |
| `post.publish` | publish | Zernio, câte un job pe platformă. Status + URL în `publish_jobs` |
| `scrape.artist` | zilnic + la cerere | postări și metrici noi |
| `analytics.daily` | **06:00 Europe/Bucharest** | snapshots, trenduri, breakouts, radar, recomandarea zilei, mesajul mascotei pentru Home |
| `reminders.tick` | la **15 min** | creează și trimite notificările după regulile din `plan/07-track-a.md` §5 (maximum 2 push-uri/zi, ore de liniște 22–09) |

Agenții AI urmează `plan/03-agenti-ai.md`. Subagenții tăi sunt în `.claude/agents/`: `backend-builder`, `ai-agents-engineer`, `integrations-engineer`, `video-tools-engineer`, `reviewer`.

## Cum lucrăm împreună

- Dacă vrei să schimbi forma unui răspuns: adaugi doar câmpuri opționale și ne scrii pe chat.
- Dacă nouă ne lipsește un câmp: îl adăugăm opțional în contract, cu valoare în fixture, și îți scriem. Tu îl faci real.
- Schema DB o editezi doar tu.
- Puncte de sincronizare: ora ~7 (onboarding → timeline → review, cu agenți reali), ora ~12 (publicare reală), ora ~16 (freeze).

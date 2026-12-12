# Track B — Date, agenți AI, integrări

Reguli pentru toate task-urile:

- Logica stă în `packages/core/src/services`. `apps/api` (Hono) doar validează (Zod din `contracts/`) și apelează serviciile. Worker-ul apelează aceleași servicii.
- Orice integrare are implementarea `demo`, iar fără cheie se folosește automat cea demo.
- **Înlocuiești stub-uri, nu creezi forme noi.** Fiecare endpoint și job există de la P0, ca stub sau simulare. Schimbi interiorul din `services/` sau din handler-ul worker-ului, iar contractul, statusurile și pașii de progres rămân la fel. Așa UI-ul lui Track A merge mai departe fără nicio schimbare.
- Testează pe scenariile din `/dev` (`06-lucru-in-paralel.md`), nu pe date făcute de mână.
- Schema DB (`packages/core/src/db/schema.ts`) o editezi doar tu. Track A îți cere în chat ce-i trebuie.
- Fiecare cifră salvată are `source` și `captured_at`.
- Fiecare apel Claude trece prin `agents/client.ts`: `claude-opus-5-5`, `messages.parse` + `zodOutputFormat`, effort explicit, fallback la refuz, log în `agent_runs`. Detalii în `03-agenti-ai.md`.
- Cheile se citesc doar din `process.env`. Nu se loghează niciodată.

---

## B1 — Auth, modul demo, API de bază
- Better Auth: email + parolă / magic link, plugin-ul de organizații (casa = org, cu `seats`; roluri `admin` / `artist`), invitații.
- `POST /api/demo/:persona` creează sau refolosește userul demo legat de artistul din seed și setează sesiunea.
- Middleware: `(app)` cere un artist, `(label)` cere rolul de admin.
- Endpoint-urile `GET /api/me`, `/api/home`, `/api/calendar`, `/api/artist/profile` citesc din DB (datele din seed).
- **Gata când:** Track A poate trece de la fixture-uri la API pe Home și Calendar.

## B2 — Ingest (date)
- Implementările reale:
  - `ScrapeCreatorsSource` (TikTok și IG după handle, sunetele populare);
  - `ZernioProvider.postStats/accountStats`;
  - `YouTubeSource`;
  - `ApifySpotifySource` (monthly listeners).
- Job-ul `scrape.artist` normalizează în `posts` + `metric_snapshots`.
- **Capturile:** la upload, Claude extrage cifrele din imagine (structured output) și le salvează cu `source: screenshot`.
- Statisticile calculate în cod (`rules/stats.ts`): mediana per format, multiplul fiecărei postări, cea mai bună zi și oră, frecvența.
- **Gata când:** pentru un handle real de TikTok se salvează ~30 de postări cu metrici în sub un minut.

## B3 — Agenții: persona (onboarding)
- `agents/analyst.ts` (draft `PersonaSheet` din postări + statistici + imagini) și `agents/assistant.ts` (sinteza cu răspunsurile → `PersonaSheet` final, `selfVsData`, `neverDoes`).
- Job-ul `persona.build`, cu progres pe pași (pentru ecranul Analyzing) → `personas` v1.
- **Gata când:** pe toți cei 3 artiști demo, fișa seamănă cu fișa „de aur” din fixture și citează postări reale din fixture.

## B4 — Agenții: timeline + critic
- Pipeline-ul `timeline.generate`: assistant (brief) → analyst (IdeaPool) → planner (PlannerOutput) → critic (CriticVerdict), apoi regenerarea celor respinse (maximum 2 runde).
- **needs_input:** dacă planner-ul întoarce `questions`, se salvează în `pipeline_questions` și statusul devine `needs_input`. `POST /api/timelines/:id/answers` reia pipeline-ul de la planner.
- Postările aprobate de critic devin `pending_artist`, iar cele respinse se păstrează cu motivul (pentru secțiunea „Rejected by your manager”).
- `POST /api/planned-posts/:id/decision`: reject + motiv → `preferences`.
- **Gata când:** la trap, „dance challenge” e respins de critic, și fiecare postare are `dataRefs` care trimit la date reale.

## B5 — Reguli, reminders, push
- `rules/releaseDeadlines.ts`: R−28 … R+7 (`01-flow.md`).
- `rules/keyMoments.ts`: praguri (10k / 50k / 100k…), aniversări, concerte în orașele din top.
- `rules/missedDays.ts`.
- Cron-ul `reminders.tick` creează `notifications`:
  - ziua de postare (dimineața);
  - mâine e un termen;
  - N zile fără postare;
  - o postare ratată.
- Web Push: chei VAPID, `POST /api/push/subscribe`, trimitere cu `web-push`; textele vin de la mascotă.

## B6 — Publicarea (Zernio)
- `ZernioProvider.connectUrl` (folosit în A2), callback-ul care salvează `profileId` în `social_accounts`.
- Upload media: `POST /api/media` (multipart → `UPLOAD_DIR`, ffprobe pentru metadate).
- `POST /api/planned-posts/:id/caption` → `caption.generate` (planner în modul descriere, pe frame-uri extrase cu ffmpeg, + critic).
- `POST /api/planned-posts/:id/publish` → un `post.publish` pe platformă → `publish_jobs`, cu status și URL. Webhook-ul sau polling-ul Zernio actualizează statusul.
- **Prima dată:** o postare reală de test pe fiecare platformă (risc: TikTok poate ieși privat). Rezultatul se notează în `05-integrari.md`.

## B7 — Analytics zilnic, radar, recomandări
- Cron-ul `analytics.daily` la 06:00 Europe/Bucharest:
  - snapshot pentru fiecare artist;
  - trendurile (hashtag-uri Apify, sunete ScrapeCreators) → `trends`;
  - breakouts calculate din snapshot-uri;
  - recomandarea zilei (assistant).
- `rules/breakoutRadar.ts`: accelerarea creșterii (panta pe 7 zile vs panta pe 30 de zile) pentru roster.
- `GET /api/analytics`, `GET /api/label/roster`, `GET /api/label/artists/:id`.
- Trendurile intră filtrate prin persona: analyst-ul marchează „fits because…” sau le elimină.

## B8 — ffmpeg: shorts + editor
- `video.edit` / `auto_shorts`:
  - momentele de energie maximă (ffmpeg `ebur128` / loudness pe ferestre de 1s) + schimbările de scenă (`select='gt(scene,0.4)'`);
  - alege 3-5 segmente de 15-30s care nu se suprapun;
  - crop 9:16 centrat, export H.264 / AAC.
- `trim_crop_text`: trim (in/out), crop (x offset pe 9:16), `drawtext` cu 3 presetări de stil (fontul în repo).
- Output-ul ajunge în `media`, legat de `parent_media_id` și, opțional, de `planned_post_id`.
- *Dacă rămâne timp:* `ai_effects`.

## B9 — Generatorul de coperte
- `HiggsfieldGenerator` (REST async + polling; apelează întâi endpoint-ul de estimare a costului) și fallback-ul `FalFluxGenerator`.
- Prompt-ul îl construiește Claude din persona (estetică) + lansare (titlu, mood): 4 variante → `media(kind: cover)`.

## B10 — Deploy (P4, poate începe mai devreme)
- VM Hetzner: Docker + Compose, `infra/deploy.sh`, Caddy cu domeniul, volumele `pgdata` și `uploads`.
- Migrații + seed pe server; `.env` pe server.
- Health check: `/api/health`.
- **Gata când:** aplicația merge pe HTTPS la domeniu, se instalează ca PWA pe un telefon, iar notificările push ajung.

# 15 — Audit: plan vs backend (Track B) vs frontend (Track A)

> Instantaneu din **12 dec., ~16:10**. Baza: commit-ul `77aae66` **plus modificările necomise din working tree** (alți agenți lucrează în paralel pe `apps/web`). Ce există doar în working tree e marcat **(necomis)**.
> Verificat: am citit codul, `tsc --noEmit` trece în `apps/web`, `apps/api`, `apps/worker` și `packages/core`, iar GET-urile live pe `localhost:3000` le-am rulat ca folk și ca label (nimic care modifică date).
> Legendă: ✅ legat cap-coadă · 🟡 parțial · ❌ lipsește. „neverificat” = nu reiese sigur din cod.

**Pe scurt:** 47 de rânduri de flux: **31 ✅ · 12 🟡 · 4 ❌**. Toate endpoint-urile din brief există și răspund (demo, fără chei). Ambele capete validează cu aceleași scheme Zod (`apps/api/src/lib/http.ts:24` și `apps/web/lib/api-client.ts:93`), deci nu există nepotriviri de nume de câmpuri. Golurile sunt funcții lipsă, nu forme greșite.

---

## 1. Matricea fluxurilor

Căile scurte: `R/` = `apps/api/src/routes/`, `S/` = `packages/core/src/services/`, `P/` = `packages/core/src/pipelines/`, `W/` = `apps/web/`, `Q` = `W/lib/queries.ts`.

### Auth și onboarding

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 1 | Landing + Try demo | D11: 3 artiști + casa, dintr-un buton | `POST /demo/:persona` `R/core.ts:17`, `S/demo.ts` | `W/app/(marketing)/page.tsx` → `DemoSheet.tsx:15` `useDemoLogin` | ✅ | Răspunde `{redirectTo}` (verificat live) |
| 2 | Signup | email + parolă | Better Auth `R/../app.ts:23`; hook-ul creează rândul `artists` (`core/auth/index.ts:38`) | `AuthForm.tsx:128` → `/api/auth/sign-up/email` (fetch direct) | ✅ | Bug-ul #6 din `14-de-la-track-a` e rezolvat |
| 3 | Login one-step | — (adăugat de B) | `POST /login` `R/core.ts:12`, `S/login.ts:32` | `AuthForm.tsx` `quickLogin` → `api.login` | ✅ | Creează contul dacă emailul e nou |
| 4 | Magic link | 01 §1: „sau magic link” | plugin `core/auth/index.ts:26` (doar în dev: link-ul apare în consolă; refuzat în producție) | niciun UI | ❌ | Acceptabil pentru demo; de spus explicit |
| 5 | Acceptarea invitației | D12, 01 §6.2 | `GET /invites/:id` + `POST /invites/:id/accept` `R/label.ts:21-25`, `S/label.ts:117-145` | **(necomis)** `invite/[token]/page.tsx:16` `useInviteInfo`; `AuthForm.tsx:48,161` `api.acceptInvite` după login | 🟡 | Merge doar după commit. Pe `77aae66`, token-ul nu era acceptat niciodată |
| 6 | Page guard | artist / label separat | `GET /me` `R/core.ts:29` | `W/proxy.ts:27-44` (matcher fără `/dev`, `/install`) | ✅ | Guard optimist; API-ul verifică oricum |
| 7 | Connect accounts | Zernio connect + handle manual + Spotify URL | `GET /onboarding/connect-url` `R/artist.ts:39`, `POST /onboarding/accounts` :48, `POST /onboarding/sync-accounts` :47 | `onboarding/connect/page.tsx:46` `api.connectUrl`; salvare `useSaveAccounts`; **(necomis)** `useSyncAccounts` :26,38 | 🟡 | Pe `77aae66` lipsea sync-ul: `saveAccounts` nu scrie `providerAccountId` (`S/profile.ts:84`), iar publicarea live pe Zernio cere id-ul (`integrations/zernio.ts:361`) |
| 8 | Analyzing | progres real, Agent 1 | `POST /onboarding/analyze` `R/artist.ts:51` → `persona.build` (`P/personaBuild.ts`) | `onboarding/analyzing/page.tsx:25` `useJob` + `StepsList` | ✅ | Pașii vin din `core/jobs/definitions.ts:12` |
| 9 | Cele 5 întrebări | 01 §1.4 | `POST /onboarding/answers` `R/artist.ts:52`, re-finalizează rider-ul (`S/profile.ts:123`) | `onboarding/questions/page.tsx:24` `useSaveAnswers` | ✅ | |
| 10 | Your profile (rider) | fișa + date lipsă | `GET /artist/profile` `R/artist.ts:55` | `onboarding/profile/page.tsx:15` `useProfile` → `PersonaSheetView` | ✅ | Rider-ul n-are dată (`Profile.generatedAt` lipsește) |
| 11 | Editarea rider-ului | „editabilă de artist” | `PATCH /artist/profile` `R/artist.ts:56` (orice câmp din `PersonaSheet`) | doar `NeverDoesSection.tsx:29` `usePatchProfile` | 🟡 | Se editează doar „never does” |

### Home, notificări, calendar

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 12 | Home | 3 cifre, obiectiv, săptămâna, Today, mascota, recomandarea | `GET /home` `R/artist.ts:60`, `S/home.ts:31` | `(tabs)/home/page.tsx:15` `useHome` | ✅ | Live (folk): 2 cifre + 1 cu `missingMessage`, toate cu `source: demo` + `capturedAt` |
| 13 | Inbox notificări | ultimele 30, deep link, citit | `GET /notifications`, `POST /notifications/:id/read` `R/notifications.ts:13,18` | `NotificationsButton.tsx:14,38-62` `useNotifications` / `useMarkRead` | ✅ | |
| 14 | Calendarul | lună + listă pe zile | `GET /calendar` `R/artist.ts:61`, `S/calendar.ts:13` | `CalendarView.tsx:24` `useCalendar`; `DayAgenda.tsx:69` `usePlannedPost` **per postare** | ✅ | N+1 cereri pentru platforme (`CalendarItem.platforms` cerut, nelivrat) |
| 15 | Mută pe mâine | „Move to tomorrow?” | `POST /planned-posts/:id/reschedule` `R/artist.ts:82` | `DayAgenda.tsx:94`, `post/[id]/page.tsx:66` `useReschedule` | ✅ | Undo pe client |
| 16 | Termenele lansării | 01: R−28…R+7; **13 §3.1: R−35/R−42, R−7 roșu, Apple R−10, YouTube R−14, R+28, `severity`** | `core/rules/releaseDeadlines.ts:4-14` (lista veche, fără `severity`), inserate la `P/timelineGenerate.ts:173` | `DayAgenda.tsx:85` „Deadline” (fără roșu) | 🟡 | Merge varianta din 01. Adăugirile P1 din 13 lipsesc |
| 17 | Momente de nerefuzat | D5: praguri, aniversări, concerte | praguri + aniversări în `P/analyticsDaily.ts:23-60`; concerte `S/shows.ts:40` + `GET/POST/DELETE /shows` `R/artist.ts:44-46` | marcaj „Moment” `DayAgenda.tsx:86`; **niciun UI pentru concerte** | 🟡 | Concertele există doar din seed (live, folk: „Concert in Cluj-Napoca” pe 26 dec.) |

### Planul (timeline)

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 18 | Wizard | tip, obiectiv, perioadă, nr. postări, data lansării | `POST /timelines` `R/artist.ts:66`, `S/timelines.ts:19` | `timeline/new/page.tsx:59` `useCreateTimeline` | ✅ | |
| 19 | Generating | Agent 2 → 1 → 3 → critic, pași reali | job `timeline.generate` `P/timelineGenerate.ts:22` | `timeline/[id]/generating/page.tsx:46-48` `useTimeline` + `useJob` | ✅ | Demo cu întârziere simulată (`agents/demo/index.ts:11`) |
| 20 | needs_input | pop-up, apoi reluare de la planner | `P/timelineGenerate.ts:114-128`, `POST /timelines/:id/answers` `R/artist.ts:70` | `generating/page.tsx:51,83` `useAnswerTimeline` + `QuestionsSheet` | ✅ | Scenariul `/dev` „needs-input” |
| 21 | Review accept/reject | motiv cu chip-uri + text; reject → preferințe | `POST /planned-posts/:id/decision` `R/artist.ts:79`, `S/plannedPosts.ts:12-33` (scrie `preferences`) | `review/page.tsx:62` + `useReviewDecisions.ts:44` `api.decide` (trimis după 5 s, pentru undo); `RejectSheet` | ✅ | Undo doar pe client |
| 22 | Ideile tăiate de critic | vizibile, cu motivul | `rejected_by_critic` + `criticReason` (`P/timelineGenerate.ts:164`); demo trap: „Dance challenge” respins garantat (`agents/demo/timeline.ts:335`) | `CutIdeas.tsx:11` „Ideas your manager cut” | ✅ | |
| 23 | Accept all → calendar | | `POST /timelines/:id/accept-all` `R/artist.ts:73` | `review/page.tsx:63,75-83` (automat când totul e decis) | ✅ | |
| 24 | Editare inline în Review | 13 #18 (P1) | — (nu există `editedByArtist`, `originalDraft`) | — | ❌ | |

### Post today

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 25 | Upload video | upload, max 500 MB | `POST /media` `R/media.ts:60` (busboy pe disc), `S/media.ts:40` → `media_ready` | `VideoSlot.tsx:24` `useUpload` | ✅ | Bug #2 probabil încă prezent (vezi §3) |
| 26 | Descrierea + hashtag-urile | **generate automat** după upload, trecute prin critic | `POST /planned-posts/:id/caption` `R/artist.ts:85` → `P/captionGenerate.ts` (frame-uri, agent, critic) | `CaptionEditor.tsx:22` `useCaption` **doar la click** „Write my caption” | 🟡 | Nu pornește singură după upload |
| 27 | Edit in Tools → înapoi | videoul editat revine în slot | `POST /tools/edit` cu `plannedPostId` → `P/videoEdit.ts:72-78` (înlocuiește media, `media_ready`) | `VideoSlot.tsx:137` → `EditorScreen.tsx:74,97-101` **(necomis: invalidare + `?post=`)** | ✅ | |
| 28 | Publish (un click) | aprobare → un click; 13 #21-22: confirm per platformă, câmpurile TikTok | `POST /planned-posts/:id/publish` `R/artist.ts:86`, `S/plannedPosts.ts:72` (cere consimțământul TikTok, altfel 400) | **(necomis)** `post/[id]/page.tsx:63,118` `usePublishPost` + `TikTokConsent` | 🟡 | Pe `77aae66`, `usePublish` (`Q`:146) nu trimitea body → **400 la orice postare cu TikTok** (trap și pop au TikTok azi). Confirm sheet complet (privacy, Duet/Stitch, draft): lipsește |
| 29 | Statusul pe platforme | status + link | `post.publish` `P/postPublish.ts` (polling), `publish_jobs` | `PublishResults` + `useJob` + refetch la 4 s (`post/[id]/page.tsx`) | ✅ | Fără `publishJobId` pe postare, pașii se pierd la reload |
| 30 | Zi ratată | „Move to tomorrow?” | `reminders.tick` marchează `missed` (`P/remindersTick.ts:28`) | `post/[id]/page.tsx` caz `missed` | ✅ | |

### Tools

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 31 | Librăria | | `GET /media` `R/media.ts:75` | `tools/page.tsx:62` `useMedia` | ✅ | |
| 32 | Auto shorts | 3-5 clipuri; „în calendar sau în librărie” | `POST /tools/shorts` `R/media.ts:90` → `P/videoEdit.ts:57` | `ShortsScreen.tsx:24-25` | 🟡 | Doar în librărie; nu le poți pune pe o zi din calendar |
| 33 | Editor | trim, crop 9:16, text | `POST /tools/edit` `R/media.ts:93`, ffmpeg (`core/video/*`) | `EditorScreen.tsx:89-90` `useEdit` + `useJob` | ✅ | ffmpeg din Homebrew n-are drawtext (`video/capabilities.ts`); Dockerfile-ul îl are |
| 34 | Copertele | profil + lansare → 4 variante | `POST /tools/cover` `R/media.ts:94` → `P/coverGenerate.ts` | `CoverScreen.tsx:29-30`; lansările din `dataRefs` (`useReleases.ts:14`) | 🟡 | Nu există `GET /api/releases`, „Use this cover”, `prompt`. Badge-ul AI apare doar în UI |

### Analytics și profil

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 35 | Analytics | creștere, obiectiv, ce a mers, consistență, breakouts, trenduri, recomandare | `GET /analytics` `R/artist.ts:94`, `S/analytics.ts`; cron 06:00 `apps/worker/src/index.ts:46` | `(tabs)/analytics/page.tsx:10` → `AnalyticsView` | 🟡 | Consistența n-are perioadă, sursă sau dată (`ConsistencyCard.tsx`, fără SourceBadge) |
| 36 | Conturile în profil | | în `Profile.accounts` | `ProfileLists.tsx:20` → `/onboarding/connect` | ✅ | |
| 37 | Setările notificărilor | tipuri oprite + ore de liniște | `GET/PATCH /notifications/settings` `R/notifications.ts:14-16` | `NotificationsSection.tsx:26,40-57,68` | ✅ | |
| 38 | Abonarea la push | web push pe PWA | `POST /push/subscribe`, `GET /push/public-key` `R/notifications.ts:19,24`; trimitere în `S/notify.ts:54` | doar `Notification.requestPermission` (`usePwaEnv.ts:37`); **fără service worker, fără `api.pushSubscribe`** | ❌ | Live: `{"key":null}` (VAPID nesetat) |
| 39 | Logout | | `POST /auth/sign-out` (Better Auth) | **(necomis)** `api.logout` + `useLogout` (`Q`:67, `AppGroup.tsx:35`) | ✅ | |
| 40 | Instalarea | D7: PWA, pași pentru iOS | — | `app/manifest.ts`, iconițe în `public/icons`, `/install`, `beforeinstallprompt` (`usePwaEnv.ts:82`), `appleWebApp` în `layout.tsx:10` | 🟡 | Fără service worker (fără shell în cache, fără push). Instalabilitatea pe Android: neverificat |

### Casa de discuri

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 41 | Roster | cifre, planificat vs postat, obiectiv, tendință | `GET /label/roster` `R/label.ts:12`, `S/label.ts` | `label/page.tsx:11` `useRoster` → `RosterList` | ✅ | Live: „Nocturn Records”, 100 locuri, 8 folosite |
| 42 | Breakout Radar | accelerare, cu sursă | `radar[]` cu `source` + `capturedAt` | `BreakoutRadar.tsx` (SourceBadge) | ✅ | Live: Lia Sorin 3.07, Tudor Velea 3.03 |
| 43 | Detaliile artistului | read-only: cifre, calendar, obiective, postări | `GET /label/artists/:id` `R/label.ts:13`, `S/label.ts:47` | `ArtistDetail.tsx:13` `useLabelArtist` | 🟡 | Calendarul merge înapoi doar 14 zile (`S/label.ts:58`, bug #8); `missingMessage` e scris pentru artist („your…”, verificat live) |
| 44 | Invitații și locuri | link sau email, N locuri | `POST/GET /label/invites` `R/label.ts:14-17` | `seats/page.tsx:12-13`, `InviteForm.tsx:17` `useInvite` | ✅ | `used` numără `artists.orgId` (`S/me.ts:13`), iar `seatsLeft` numără rânduri `member` (`S/label.ts:113`): pot diverge |
| 45 | Push campaign to artist | 13 #38 (P1) | — (nici `POST /api/label/campaigns`, nici `planned_posts.source`) | — | ❌ | |
| 46 | Label read-only | casa doar citește | rutele label: doar GET + invitații (`R/label.ts`) | fără acțiuni de editare | ✅ | |

### Dev

| # | Pas | Plan | Backend | Frontend | St. | Notă |
|---|---|---|---|---|---|---|
| 47 | Scenariile `/dev` | 06: fiecare stare la un click | `POST /dev/scenario/:id` `R/core.ts:23`, `S/devScenarios.ts` (9 scenarii, oprite cu `DEMO_MODE=false`) | `W/app/dev/page.tsx:17-26,58` | ✅ | |

---

## 2. Endpoint-uri nefolosite și apeluri fără backend

**Backend-ul le are, frontend-ul nu le apelează** (în working tree-ul de la 16:10):

| Endpoint | Unde | Ce lipsește în UI |
|---|---|---|
| `GET/POST/DELETE /api/shows` | `R/artist.ts:44-46` | Formularul de concerte (D5). `api.shows/addShow/deleteShow` există în `api-client.ts:174-176`, dar nu le cheamă nimeni |
| `POST /api/push/subscribe`, `GET /api/push/public-key` | `R/notifications.ts:19,24` | Service worker + abonare |
| `POST /api/webhooks/zernio` | `R/webhooks.ts:6` | Normal: îl apelează Zernio. Răspunde 404 cât Zernio nu e live (`S/webhooks.ts:21`) |
| Magic link (`/api/auth/sign-in/magic-link`) | `core/auth/index.ts:26` | Niciun UI |
| `scrape.artist` (job) | `P/scrapeArtist.ts` | Nu-l pornește nimic: niciun endpoint, niciun cron. Ingestul zilnic îl face `analytics.daily` |
| `POST /api/media/:id/read-screenshot` | — | Scos intenționat de B (`27d9b48`). Copy-ul din plan („upload screenshots”) e învechit |

Pe `77aae66`, `inviteInfo`, `acceptInvite` și `syncAccounts` erau și ele nefolosite. În working tree sunt legate **(necomis)**.

**Frontend-ul le cheamă, backend-ul nu le are:** niciunul. Singurul apel din afara `api-client` era `fetch("/api/auth/sign-out")`, mutat acum în `api.logout` (necomis).

---

## 3. Nepotriviri de contract și bug-uri deschise

**Forma:** nu există nepotriviri de câmpuri. Ambele capete parsează cu aceleași scheme, iar `tsc` trece. Problemele sunt semantice:

| Ce | Detaliu | Impact |
|---|---|---|
| Publish fără body | `usePublish` (`Q`:146) trimite `{}`. API-ul cere `tiktok.{contentPreviewConfirmed, expressConsentGiven}` dacă TikTok e printre platforme (`S/plannedPosts.ts:79`) | Pe `77aae66`: 400 la publicarea trap/pop. Reparat în working tree (`usePublishPost`), **de comis** |
| Lansările pentru coperte | nu există `releases` în contract; UI-ul le scoate din `dataRefs` (`useReleases.ts:20`) | Fragil: fără un dataRef de tip release pe Home, ecranul nu are ce oferi |
| Cererile din `14-de-la-track-a` nelivrate | `CalendarItem.platforms`, `PlannedPost.publishJobId`, `Profile.generatedAt`, `topPosts` cu `views/url/source/capturedAt`, `whatWorked[].format`, `consistency.period`, `CoverRequest.prompt`, `POST /releases/:id/cover`, decizia `undo`, `missingCode` | Livrate: doar `GET /invites/:id`, `radar[].source/capturedAt` |
| Contractele cerute de 13 | `severity`, `releaseType`, `aiGenerated`, `platformOptions` (există doar pentru TikTok), `editedByArtist`/`originalDraft`, `weeksActive`/`weeksPlanned`, `planned_posts.source` | Niciunul nu există |
| Bug #2 (upload cu tip greșit) | `prepareUpload` aruncă în handler-ul busboy (`R/media.ts:29`). Promisiunea respinsă rămâne neprinsă până la `close`, iar API-ul n-are handler `unhandledRejection` (`apps/api/src/index.ts`) | Probabil încă oprește procesul. Neverificat la rulare (n-am vrut să opresc API-ul comun) |
| Bug #4 (id-uri care nu sunt UUID) | nicio validare UUID în servicii | 500 în loc de 400 sau 404 |
| Bug #7 (pop „+440%”) | curba din `fixtures/pop.ts:90` dă ~+440% pe 7 zile la streams | Probabil încă prezent |
| Bug #8 (calendarul label) | `S/label.ts:58`: −14 zile | Deschis |
| Bug #5 (race la login-ul demo) | — | Neverificat |

---

## 4. Cerințe din plan care nu sunt construite

| Principiu / cerință | Stare | Dovada |
|---|---|---|
| Fiecare cifră are sursa și data | 🟡 | Home, Analytics, roster, radar: ✅ (SourceBadge). Lipsesc: consistența (fără perioadă/sursă), rider-ul (fără `generatedAt`) |
| Criticul respinge formatele de influencer, iar respingerile se văd | ✅ | `agents/policy.ts:21-35` (`allowedIfPillar` = 13 #12); `CutIdeas.tsx`; badge-ul exact „Rejected by your manager” (13 #20): textul e „Ideas your manager cut” |
| Respingerile artistului devin preferințe | ✅ | `S/plannedPosts.ts:18-31` → `preferences`; folosite în brief, idei și critic (`P/timelineGenerate.ts:35,70,134`); afișate în `LearnedGroup` |
| Remindere / push (max 2/zi, ore de liniște) | 🟡 | Backend complet: `P/remindersTick.ts`, `S/notify.ts:37,67,73`, cron la 15 min. Push-ul nu ajunge (fără service worker, fără VAPID). 13 #26 cere **max 1/zi** la ora aleasă: codul are 2. `daily_brief` nu e generat nicăieri |
| Termenele calculate înapoi de la lansare | 🟡 | Doar varianta 01. Lipsesc R−7 roșu (hard), R+28, Apple R−10, YouTube R−14, pre-save R−28, `severity`, vinerea ca zi implicită |
| Momente de nerefuzat | 🟡 | Praguri + aniversări: ✅ (cron). Concerte: backend ✅, UI ❌ |
| Datele lipsă se văd | ✅ | `Stat.missingMessage` (Home), `DataGapsGroup`, gap-urile din rider |
| Demo cu zero chei | ✅ | `core/config.ts:35`; fiecare integrare are demo (`integrations/index.ts`); agenți demo deterministici |
| Comutatorul `LIVE_INTEGRATIONS` | 🟡 | Merge per integrare (cheie + listă + `BCKSTAGE_FORCE_DEMO`). Pentru Anthropic e **totul sau nimic** (`agents/index.ts:11`): nu poți porni live doar criticul și descrierea (13 §4.5, #17) |
| Label read-only | ✅ | Doar GET + invitații |
| Push campaign, cohortă, „where to put budget” (13 #38-40) | ❌ | Lipsesc din ambele track-uri |
| Streak în săptămâni active (13 #28, #37) | ❌ | `Consistency` are doar planned / posted / missed |
| Confirm sheet complet pentru TikTok (13 #22) și badge AI trimis la platforme (#24) | 🟡 / ❌ | Există doar checkbox-ul de consimțământ (necomis). Badge-ul AI apare doar în UI-ul copertelor |
| Auto-deploy prin GitHub Action (07 §4) | ❌ | Nu există `.github/workflows`. Deploy manual: `infra/deploy.sh` |

---

## 5. Integrările live: ce trebuie ca să meargă

Regula comună (`core/config.ts:35`): cheia în `.env` **și** numele în `LIVE_INTEGRATIONS`, fără `BCKSTAGE_FORCE_DEMO=1`. Artiștii demo (`demoKey`) rămân pe demo la sursele sociale și la Zernio (`integrations/index.ts:44-87`). **Agenții nu fac excepția asta.**

| Integrare | De pus | Codul | Atenție |
|---|---|---|---|
| **Anthropic** (agenți) | `ANTHROPIC_API_KEY` + `anthropic` | Complet: `agents/client.ts` (model, betas, fallback, refusal, `cache_control`, `agent_runs` cu cost) | Global: pornește live și persona, și timeline-ul, și **`dailyInsights` la cron pentru fiecare artist (inclusiv cei 8 din label)**. Lipsește un comutator per agent |
| **Zernio** connect / publish / analytics | `ZERNIO_API_KEY` + `zernio`, `ZERNIO_WEBHOOK_SECRET`, webhook-ul setat în Zernio pe `https://<domeniu>/api/webhooks/zernio`, `APP_URL` = URL-ul public (redirect-ul de connect: `S/profile.ts:46`) | Complet: profil, connect, `listAccounts`, publish cu creator-info TikTok, polling, stats (`integrations/zernio.ts`) | Publicarea are nevoie de `providerAccountId`, pe care îl scrie doar `sync-accounts` (legat în UI doar în working tree). Artiștii demo rămân pe demo, deci pentru postarea reală din pitch e nevoie de un cont real conectat |
| **ScrapeCreators** | `SCRAPECREATORS_API_KEY` + `scrapecreators` | Complet (onboarding + trenduri) | 13 #43: dezactivat la demo (Art. 9.5) |
| **Apify** | `APIFY_TOKEN` + `apify` | Complet, doar la cron (TikTok, IG, Spotify listeners) | Lent (până la 300 s) |
| **YouTube** | `YOUTUBE_API_KEY` + `youtube` | Complet | Gratis (10k unități/zi) |
| **Higgsfield** | `HIGGSFIELD_API_KEY` (`KEY_ID:SECRET`) + `higgsfield` | Complet (generate + poll) | 07 spune că mascota se face prin conectorul Higgsfield, nu prin API. Pentru coperte e nevoie de cheia API |
| **fal** | `FAL_KEY` + `fal` | Complet (fallback după Higgsfield) | |
| **Web Push** | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (fără `LIVE_INTEGRATIONS`) | Backend complet (`integrations/webpush.ts`, `S/notify.ts`) | **Frontend-ul lipsește:** `public/sw.js`, înregistrarea, `pushManager.subscribe` cu `api.pushPublicKey`, apoi `api.pushSubscribe`, plus `notificationclick` → `url`. HTTPS obligatoriu; pe iOS doar din aplicația instalată |

---

## 6. Top 10 goluri pentru demo

Ordinea urmează flow-ul de 60 s și grila (Impact 30, Funcționalitate 25, Originalitate 20, Aplicabilitate 15, Prezentare 10).

| # | Golul | Owner | Fix concret |
|---|---|---|---|
| 1 | **Publish pică la postările cu TikTok** (trap și pop azi): pe `main`, UI-ul nu trimite consimțământul | A | Comite `TikTokConsent.tsx` + `usePublishPost.ts` din working tree; apoi scoate `usePublish` din `queries.ts` sau dă-i un body. Test: `/dev?scenario=media-ready` → Publish |
| 2 | **Termenele din pitch lipsesc** („R−7 roșu și R+28”, 13 §3.1) | B + A | B: extinde `RELEASE_DEADLINES` (R−35 rec., R−28 pre-save, R−21 pitch, R−14 YouTube, R−10 Apple, R−7 hard, R+28) și adaugă `severity` (aditiv) pe `CalendarItem`. A: marcajul roșu pentru `hard` în `DayAgenda` / `MonthGrid` |
| 3 | **Criticul live pe scenă fără să pornească tot** (13 #17) | B | Comutator per agent, de ex. `LIVE_AGENTS=critique,caption,critiqueCaption` citit în `agents/index.ts`; restul rămâne demo / pre-generat |
| 4 | **Upload-ul poate opri API-ul** (bug #2) și id-urile greșite dau 500 (#4) | B | Prinde eroarea din `prepareUpload` în handler-ul `file` (reject + `stream.resume()`), adaugă `process.on("unhandledRejection")` care loghează, plus validare UUID → 404 în servicii |
| 5 | **„Push campaign to artist”** (13 #38, diferențiatorul casă–artist) | B + A | B: `POST /api/label/campaigns {artistId, releaseId?, slots[]}` → `planned_posts` cu `status: pending_artist` și `source: "label"`. A: buton în `ArtistDetail` + badge „From your label” în Review |
| 6 | **Descrierea nu se scrie singură după upload** (Flow 4.4) | A (sau B) | A: în `VideoSlot` `onSuccess`, dacă `post.caption` e gol, pornește `useCaption` și dă `jobId` mai departe către `CaptionEditor`. Sau B: pornește `caption.generate` din `finishUpload` |
| 7 | **Vederea casei pe un artist** | B | `S/label.ts:58` → −30 de zile (bug #8); `missingMessage` neutru pentru label (sau `missingCode`); `consistency` ca săptămâni active (13 #37) |
| 8 | **Push / PWA nu merg** (mascota cu remindere e povestea de Impact) | A + B | A: `public/sw.js` (cache-ul shell-ului, `push`, `notificationclick`), înregistrat în `providers.tsx`; abonarea din `NotificationsSection` cu `api.pushPublicKey` → `api.pushSubscribe`. B: generează VAPID pe server și pune-l în `.env` |
| 9 | **Copertele fără lansări reale și fără „Use this cover”** | B + A | B: `GET /api/releases` (sau `Profile.releases`), `POST /api/releases/:id/cover`, `CoverRequest.prompt?`. A: înlocuiește `useReleases` (dataRefs) cu endpoint-ul |
| 10 | **Concertele n-au UI** (D5), deși backend-ul e gata | A | Listă + formular în Profile (sau la „Tour” în wizard) cu `api.shows` / `addShow` / `deleteShow`; invalidează `["calendar"]` și `home` |

Merită spus și:
- Editarea inline în Review (13 #18) lipsește complet (A + contract).
- Shorts nu pot fi puse pe o zi din calendar.
- `CalendarItem.platforms` ar scoate N+1-ul din `DayAgenda`.
- Casa din demo se numește „Nocturn Records” (`fixtures/label.ts:9`). E consecvent cu 11 („nu pretindem un parteneriat”). Pitch-ul o poate prezenta ca „o casă ca Global”.
- **Înainte de demo, comite working tree-ul** (invitații, sync-ul conturilor, TikTok, logout).

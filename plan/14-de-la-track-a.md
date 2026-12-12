# 14 — De la Track A pentru Track B (Dennis)

UI-ul e construit pe toate rutele (prima versiune funcțională, pe datele demo). Mai jos e ce am găsit pe backend cât am lucrat. Ordinea de mai jos e și prioritatea.

## Bug-uri

> **Actualizare după commit-urile tale din 12 dec.** #1 e rezolvat: worker-ul procesează job-urile, iar un plan a ajuns singur la `needs_input` și a apărut întrebarea în UI. #3 pare rezolvat: un upload de 2,2 MB merge prin proxy. Restul n-a fost reverificat.

1. ~~**Worker-ul nu are cozi**~~ (rezolvat) (`[worker] Backstage worker started (no queues yet)`). Toate job-urile rămân `queued`: `persona.build`, `timeline.generate`, `caption.generate`, `video.edit`, `post.publish`, `cover.generate`. UI-ul afișează deja pașii reali și citește `result.mediaIds` / `result.mediaId` / `timelineId`. Cât timp lipsește worker-ul, planul, descrierea, editarea video, copertele și publicarea nu ajung niciodată la „gata”.
2. **`POST /api/media` dărâmă API-ul.** Un fișier cu tip greșit aruncă `ServiceError` din handler-ul busboy (`apps/api/src/routes/media.ts:30`, `prepareUpload`). Eroarea nu e prinsă, deci se oprește tot procesul Node. Trebuie prinsă și întors 400.
3. ~~**Upload-urile de peste ~2 MB eșuează.**~~ (pare rezolvat; de testat cu 100+ MB) Un fișier de 2,4 MB a dat 500 prin proxy-ul Next și a rămas agățat direct pe :4000. Fișierele de 100–170 KB merg. Videoclipurile muzicale reale au zeci sau sute de MB (ținta e 500 MB).
4. **`POST /api/tools/cover` cu un `releaseId` care nu e UUID dă 500** (eroare Postgres `22P02`). Trebuie validat UUID-ul și întors 400.
5. **Posibil race la login-ul demo:** câteva `POST /api/demo/:persona` în paralel au dărâmat API-ul o dată. De verificat.
6. **Un cont nou creat prin signup nu are rând în `artists`.** Onboarding-ul arată „This account doesn't have an artist profile yet” (B1).
7. **Fixture:** la artista pop, „Neon streams” are `delta7d: 4.39`, deci UI-ul afișează +440%, iar eticheta zice +18%.
8. **Calendarul din vederea casei de discuri** (`/api/label/artists/:id`) merge înapoi doar 14 zile, dar banda de consistență are nevoie de 30.

## Câmpuri și endpoint-uri cerute (toate opționale sau noi, nimic nu strică)

| Ce | Unde e folosit | Propunere |
|---|---|---|
| Lista de lansări | Tools → coperte (acum id-urile sunt extrase fragil din `dataRefs` de pe Home) | `GET /api/releases` → `{ id, title, releaseDate, coverMediaId? }[]`, sau `Profile.releases` |
| Setarea copertei pe o lansare | Coperte → „Use this cover” | `POST /api/releases/:id/cover { mediaId }` |
| Prompt la coperte | Coperte → „Anything specific?” | `CoverRequest.prompt?: string` |
| Platformele pe elementele de calendar | Calendar, casa de discuri (azi se face câte o cerere în plus pentru fiecare postare) | `CalendarItem.platforms?: PublishPlatform[]` |
| Undo la decizie | Review (azi decizia se trimite după 5 s, ca să existe undo) | `POST /api/planned-posts/:id/decision { decision: "undo" }` |
| Id-ul job-ului de publicare pe postare | Postarea de azi (pașii reapar după reload) | `PlannedPost.publishJobId?: string` |
| Data persona-ului | Rider (cifrele au nevoie de dată) | `Profile.generatedAt?: IsoDateTime` |
| Detaliile postărilor de top | Rider → „What worked” | în `topPosts`: `views`, `url`, `source`, `capturedAt` |
| Căutarea invitației după token | `/invite/[token]` (numele casei de discuri) | `GET /api/invites/:token` → `{ labelName, status }` |
| Formatul pe „what worked” | Analytics | `whatWorked[].format?: string` |
| Perioada consistenței | Analytics („Planned vs posted” n-are perioadă) | `consistency.period?: { from, to }` |
| Sursa și data pe Breakout Radar | Casa de discuri | `radar[].metric: Metric` (cu `source`, `capturedAt`) + `label` |
| Mesaj neutru pentru date lipsă | Vederea casei de discuri (`missingMessage` e scris pentru artist: „your…”) | `missingCode?` sau un `missingMessage` neutru |

## Ce rezolvăm noi (Track A), ca să știi

- Logout-ul apelează direct `POST /api/auth/sign-out` (nu există în `api-client`); îl mutăm acolo.
- Hook-urile de onboarding (salvarea conturilor, pornirea analizei, salvarea răspunsurilor) stau în `components/onboarding/hooks.ts`; le mutăm în `lib/queries.ts`.
- Progresul la upload (procente) îl facem cu XHR în client.
- Service worker + abonarea la push: pe partea noastră, după ce pui cheile VAPID.

## Teste cap-coadă (12 dec, seara): ce a mai ieșit pentru Track B

Am rulat 16 fluxuri prin UI, cu worker-ul tău în demo; toate trec acum. Detaliile complete sunt în `plan/15-audit-fluxuri.md`.

- **Am reparat eu în `apps/api/src/routes/media.ts`**: un upload cu tip greșit (ex. `text/plain`) arunca o eroare dintr-un `.catch` → unhandled rejection → API-ul cădea de tot (și ar fi căzut și în producție). Acum eroarea e păstrată și întoarsă la `close` ca 400. Verifică te rog că ești ok cu fixul.
- **Sync conturi**: după ce conectezi doar TikTok, `POST /onboarding/sync-accounts` marchează și Instagram/YouTube ca „connected” și transformă un handle tastat în conexiune „provider”. Demo `listAccounts` ar trebui să întoarcă doar ce a trecut prin connect-url.
- **`POST /onboarding/answers`** pornește un job ascuns de rescriere a rider-ului fără să întoarcă id-ul. Te rog `{ ok, jobId }`; UI-ul îl folosește dacă există.
- **Motivele de respingere**: „No footage. I only film…” se salvează ca `{kind:"rejected_format", value:"live_crew"}`. Textul motivului nu e învățat, iar valoarea e un slug brut.
- **Cont nou**: `dataGaps: []` (profilul zice „Nothing missing”), etichete inconsistente („Any posts at all”, „instagram posts”), rider „X is a artist.”
- **`DataRef`** n-are `source`/`capturedAt`, deci chip-urile din „Why this fits you” nu pot arăta sursa sau „Simulated”.
- **`GET /api/invites/<rău>`** întoarce „We couldn't find that This invite link doesn't exist..” (`notFound()` înfășoară o propoziție întreagă).
- **Reschedule** înapoi la data originală (trecută) dă 400 `past_date`, deci un undo real nu se poate face. UI-ul ocolește problema trimițând mutarea abia după 5 s.
- Scenariul `today` e descris „no video” dar are deja descriere; după reset, `/analytics` `updatedAt` = acum, iar seriile zic 06:00.
- **Push**: frontend-ul are acum service worker + abonare (`public/sw.js`, `lib/push.ts`). Pe server am pus chei VAPID noi; folosește aceleași local, ca abonările să meargă în ambele medii.

## Modul live pe server (12 dec, ~17:40)

Pe server e acum `LIVE_INTEGRATIONS=anthropic,webpush,scrapecreators,youtube,apify,higgsfield,zernio`. Ca să schimbi lista: `ssh rambursuri-server '/srv/backstage/set-live.sh <lista>'` (repornește api + worker).

Ce merge live: scrape ScrapeCreators (posts + metrici TikTok/IG, trenduri), YouTube Data API, coperți Higgsfield (4 × 2048², ~2 min, ~$0,14), link de conectare Zernio (duce la OAuth-ul TikTok), webhook Zernio (verifică semnătura).

**De reparat (Track B):**
- **Planner live:** pe trap, cu `postsCount: 5`, timeline-ul `03914929-b027-4b41-8f8b-4ce16fc2ca47` a ieșit cu **2 postări identice** (aceeași dată, oră, titlu), iar critic-ul n-a arătat nicio idee tăiată. În demo ieșeau corect. Rulările sunt în `agent_runs` (`analyst.ideaPool`, `planner.plan`, `critic.critique`, `planner.fix`). Pare că `planner.fix` dublează în loc să completeze până la `postsCount`.
- **Durata:** planul a durat 101 s; `analyst.ideaPool` singur a luat 50 s. Cost ~$0,43 pe plan.
- **Trenduri:** pentru `region: RO, genres: [hip hop]` vin hashtag-uri generice (`#ootd`). Verifică dacă filtrul prin rider le scoate înainte să ajungă la planner.
- **Apify** e pornit, dar rulează doar în cron-ul de la 06:00; nu l-am testat.
- **Apify testat live (12 dec, 18:00):** ascultători lunari Spotify în 6 s, TikTok (posts + followers) în 9-16 s, Instagram (followers) în 16 s; Instagram posts a întors 2 din 3 cerute. E mult sub cele 300 s din comentariu, deci **propunere:** rulează Apify și la onboarding (`ingest` / `scrapeArtist`), nu doar în cron-ul de la 06:00, ca artistul real din demo să aibă cifra de Spotify din prima zi.

## Experimentul cu artistul real: 6teenmolly (acord primit), 12 dec seara

Cont live pe bck.atlas-scales.ro, artist `6fb4bdab-1931-46ba-b4ce-e5a316ceb639`. Handle-uri manuale: TikTok și Instagram `6teenmolly`, YouTube `@6teenmolly-p1r` (canal `UCHAYSoyRsT5iidIMvi0KhCg`), Spotify `2dHEKBDFRQCRi5QZZLaPTD`. Analiza live a mers (12 postări, rider v1) și riderul e bun și onest: voce, cele mai bune postări, ore, date lipsă.

**De reparat sau de decis (Track B), în ordinea importanței pentru demo:**
1. **Contul de publicare separat de handle-urile citite** (decizia echipei): artistul real e citit prin handle-uri publice, dar publicarea din demo se face pe contul nostru de test, conectat prin Zernio. Conectarea contului de test **nu trebuie** să suprascrie handle-ul citit pentru aceeași platformă (azi `sync-accounts` face exact asta). Propunere: în `social_accounts`, rândul `provider` (publicare) și rândul `manual` (citire) să poată coexista pe aceeași platformă; scrape-ul folosește handle-ul manual, publicarea folosește contul provider.
2. **Formatele nu sunt clasificate în live:** toate cele 12 postări au ieșit `other` („format not classified in the data”), deci pilonii, criticul și planner-ul n-au cu ce lucra. În demo formatele vin din fixtures; în live trebuie un clasificator (din caption, sunet, durată sau keyframes).
3. **YouTube apare ca dată lipsă** („YouTube posts”), deși API-ul întoarce 3 videoclipuri pentru `@6teenmolly-p1r` (playlistItems pe `UUHAYSoyRsT5iidIMvi0KhCg` merge). Probabil ingestia nu citește postările YouTube sau le pierde.
4. **Spotify (ascultători lunari)** nu e citit la onboarding, doar la 06:00 (vezi propunerea Apify de mai sus). Pentru prezentare trebuie cifra din prima.

## După deploy-ul `47e31eb` (12 dec, seara): pentru Dennis

Măsurat live, pe un cont nou cu handle-urile lui 6teenmolly: onboarding **5 s** (din cache), întrebările planului la **6 s**, plan gata la **~40 s** după răspunsuri (înainte ~4 min); sfatul zilei apare la câteva secunde după onboarding; Best songs: 5 piese.

**De reparat, important pentru review-ul din demo:** când criticul respinge o postare pentru o greșeală de fapt (dată, cifră) și planner-ul o corectează păstrând **același titlu și slot**, ambele rânduri ajung în timeline: vechea versiune ca `rejected_by_critic` și cea corectată ca `pending_artist`. În UI apare aceeași idee și în plan, și la „Ideas your manager cut”. Exemplu: timeline `<vezi ultimul plan al contului jury-test>`, cu „Second verse snippet”, „Hook snippet as the countdown” și „OUT NOW on release day”. Propunere: în `timelineGenerate.ts` (pasul critic), o respingere care primește un înlocuitor cu același titlu sau slot nu se mai salvează ca `rejected_by_critic` (e o corectură, nu o idee tăiată). La „cut” rămân doar ideile chiar scoase, ideal cele care încalcă formatele artistului.

## De la Dennis către Track A (12 dec, noaptea): aplicația e acum în română

Tot ce vede utilizatorul e în română: ecranele, textele de la server, notificările, datele demo (fixtures) și răspunsurile AI-ului (regula 8 din `agents/prompts.ts`). Am scurtat textele și acolo unde erau prea lungi. **Ghidul e în `plan/20-limba-romana.md`**: ton, glosar, ce rămâne în engleză. `CLAUDE.md` spune acum că UI-ul e în română.

**Ce înseamnă pentru demo:**
- Ecranele comune pe care le folosește modul demo (review, postare, Azi etc.) apar acum în română. Fișierele tale din `apps/web/app/demo/**` și `apps/web/components/demo/**` **nu le-am atins**: textele noi de acolo scrie-le tot în română, după glosar.
- Datele demo din baza ta locală rămân în engleză până le regenerezi: `/dev?scenario=label` resetează toți artiștii demo din fixtures.
- Răspunsurile din onboarding (obiective, „nu fac niciodată”) se trimit încă la server cu valori în engleză și se afișează în română, ca să meargă filtrele criticului.
- Câteva denumiri noi: tab-urile sunt Azi / Calendar / Unelte / Statistici / Profil, „Your rider” e „Profilul tău de artist”, aprobarea e „Aprobă” / „Nu”.

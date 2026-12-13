# guide.md · Ultimele funcționalități pentru juriu (13 dec, sesiune separată)

Rulezi singur, de la cap la coadă, pașii de mai jos. Citește întâi `CLAUDE.md`, `plan/19-decizie-demo-vs-live.md` și `plan/22-plan-final-juriu.md`. Codul, comentariile și commit-urile sunt în engleză; tot ce citește un om în aplicație e în română (`plan/20-limba-romana.md`).

## 0. Reguli pentru sesiunea asta

- **Doar backend.** Lucrezi în `packages/core/**`, `apps/api/**`, `apps/worker/**`, `infra/**`. **Nu atingi `apps/web/**`**: Dennis face tot frontend-ul, după `plan/23-frontend-dennis.md`. Contractele (`packages/core/src/contracts/**`) se schimbă doar aditiv (câmpuri și endpoint-uri noi, opționale), ca ecranele de acum să meargă în continuare.
- **Nu suprascrii munca lui Dennis.** `git pull --rebase` înainte de fiecare push, niciodată force-push, niciodată revert sau reformatare pe fișierele lui. Commit-uri mici, cu prefix `B:`.
- **Nu mai există aplicație demo.** Fără dev tools, fără butoane ascunse, fără personaje demo. Juriul intră doar în contul real al lui Holy Molly (`POST /api/jury`, contul din `JURY_EMAIL`). Implementările demo ale integrărilor rămân (CLAUDE.md, non-negotiable 5: aplicația merge și fără chei), dar nu mai sunt o intrare în aplicație.
- **Publicarea din contul ei rămâne simulată**: conturile ei au `provider_account_id = demo:jury:<platform>`, așa că `RoutedPostingProvider` nu ajunge niciodată pe conturile ei reale. Nu schimba asta.
- **Nimic inventat.** Orice cifră are sursă și dată; orice vers citat e copiat exact din date; sunetul pus peste clipuri vine doar din piesele ei (canalele ei oficiale, permis de Art. 9.1 pentru artiștii Global Records), niciodată sunete trend sau muzica altora.
- **Deploy singur, după fiecare pas testat local**, apoi smoke test pe live (pasul 1). **Freeze la 09:15**: după ora asta, doar reparații la ce pică în smoke test. Predarea e la 10:05.
- **Buget:** cel mult ~25 $ la Claude (vezi `agent_runs.cost_usd`) și cel mult ~200 de credite ScrapeCreators. Nu refaci analiza completă a lui Holy Molly pe live decât dacă un pas chiar o cere.

## Mediu și acces

- Local: Node 22 e la `/Users/AtlasSL/.nvm/versions/node/v22.22.1/bin` (pune-l primul în `PATH`). `pnpm` prin corepack e stricat: typecheck cu `../../node_modules/.bin/tsc --noEmit -p .` în fiecare pachet (`packages/core`, `apps/api`, `apps/worker`, `apps/web`), teste cu `npx tsx --test src/agents/policy.test.ts` în `packages/core`.
- API și worker local, cu integrări reale: `export LIVE_INTEGRATIONS=anthropic,scrapecreators,youtube,apify JURY_EMAIL=holymolly2@test.localhost`, apoi `npx tsx --env-file-if-exists=../../.env src/index.ts` în `apps/api` și în `apps/worker` (în fundal). Postgres local e pe `DATABASE_URL` din `.env`.
- **Copia locală de test:** artistul `3be95f9b-5e3e-4a8b-864e-f8b74c764dda` (utilizator `holymolly2@test.localhost`), cu 230 de postări, 20 de fișe video și un plan. Intri ca el cu `curl -c cookies -X POST -H 'origin: http://localhost:3000' localhost:4000/api/jury`.
- **Live:** `https://bck.atlas-scales.ro`, contul juriului `holymolly@jury.bckstage.ro`, artistul `6f16b390-2854-48f8-91ba-4de471d9e555`. Intri cu `curl -c cookies -X POST -H 'origin: https://bck.atlas-scales.ro' https://bck.atlas-scales.ro/api/jury`.
- Server: `ssh rambursuri-server`. Deploy: `ssh rambursuri-server 'cd /srv/backstage && ./infra/deploy.sh'` (pull, build, migrate, restart). SQL: `ssh rambursuri-server 'docker exec bckstage-postgres-1 psql -U postgres -d bckstage -Atc "<sql>"'`. Loguri: `docker logs bckstage-worker-1`. Nu afișa niciodată valori din `.env`.
- **YouTube blochează descărcările de pe server** („cere login”). Clipurile de pe YouTube se descarcă local cu `yt-dlp` și se urcă cu `POST /api/media` (multipart, câmpurile `kind=archive` și `title`). Cele 7 videoclipuri ale ei sunt deja urcate așa pe live.

## Ce există deja (nu reconstrui)

- Fișe video: `packages/core/src/pipelines/videoCards.ts`, `agents/videoCard.ts` (cadre + transcriere → `posts.video_card`).
- Galeria: `archive_items` (importate de pe platforme) și `media` (fișierele). Pe live: 6 de pe TikTok și 6 de pe Instagram importate, 7 urcate (YouTube); 6 rânduri YouTube eșuate.
- Reîmprospătare: `pipelines/refreshGenerate.ts` (alege momente după un scor de sunet și scene din `video/segments.ts`, randează vertical cu `video/render.ts`, lipește). Fără AI.
- Clipuri scurte: `POST /api/tools/shorts`. Editor: `POST /api/tools/edit` (trim, `crop.x`, text cu preset). Copertă: `POST /api/tools/cover`.
- Postarea din plan are deja `suggestedRefreshMediaId`; caption din cadre: `caption.generate`; publicare: `post.publish`.

---

## Pașii

Fă-i în ordinea asta. După fiecare: typecheck pe toate pachetele, test local, commit, push, deploy, smoke test pe live.

### 1. Scoatem intrările demo și facem smoke test-ul

**Construiește:**
- Șterge rutele `POST /api/demo/:persona` și `POST /api/dev/scenario/:id` din `apps/api/src/routes/core.ts` și serviciile folosite doar de ele (`services/demo.ts`, `services/devScenarios.ts`, dacă nu le mai folosește nimic). Păstrează `auth.api.demoSignIn` (îl folosește `/api/jury`) și implementările demo ale integrărilor. `DemoPersona` și `DevScenario` din contracte rămân (le importă încă `apps/web`; le scoate Dennis).
- Pe live, șterge artiștii demo din seed (rândurile cu `demo_key` nenul sau `is_demo = true`, plus organizația demo a casei de discuri și utilizatorii lor). **Nu șterge niciun alt cont.** Verifică întâi cu `SELECT` ce se șterge și scrie numărul în commit.
- `infra/smoke-jury.sh <baseUrl>`: intră ca juriu, apoi verifică `GET /api/me`, `/api/home`, `/api/artist/profile`, `/api/timelines/<reviewTimelineId>`, `/api/analytics`, `/api/media`, `/api/archive`. Eșuează dacă vreun răspuns nu e 200 sau dacă: profilul n-are `persona` și minim 3 formate, Home n-are `reviewTimelineId` (sau o postare azi/următoare), planul n-are minim 8 idei, galeria are sub 10 clipuri, statisticile n-au `growth`.

**Testează:** scriptul trece local și pe live. `POST /api/demo/pop` dă 404.

### 2. Galeria: fiecare clip spune ce e

**Construiește:**
- Pe `Media` (contract) câmpuri opționale noi: `title` (de ex. „5 minute · videoclip oficial”), `label` (de ex. „Live · Expirat”, „Acustic · acasă”), `sourcePlatform`, `views` (`Metric`, cu sursă și dată, când vine de pe o postare), `thumbUrl`.
- `media.video_card` (jsonb, `VideoCard`) + migrație. Funcție `understandMedia(artistId, mediaId)` care refolosește `readVideo` pe fișierul local (cadre cu `extractFrames`, transcriere dacă media vine de la o postare TikTok sau din subtitrări). Rulează-o pentru toată galeria lui Holy Molly pe live (≈19 clipuri, ≈1 $). Pentru clipurile care vin din `archive_items`, ia titlul, platforma și vizualizările de acolo.
- Thumbnail: la `finishUpload` și la import scoate un cadru (ffmpeg, la ~1 s) lângă fișier; servește-l la `GET /api/media/:id/thumb`; `thumbUrl` îl indică. Generează-le și pentru media existentă.
- `GET /api/archive` nu mai întoarce rândurile eșuate care au deja o copie urcată (același titlu sau aceeași piesă); pe live, marchează cele 6 rânduri YouTube eșuate ca acoperite de upload-uri.

**Testează:** `GET /api/media` pe live: toate cele ≈19 clipuri au `title`, `label` și `thumbUrl` care se deschide. Etichetele sunt corecte când te uiți la clip (verifică manual 5).

### 3. Reîmprospătare v2: AI-ul înțelege clipurile

**Construiește:**
- `RefreshRequest` (aditiv): `mediaIds` (din galerie, nu doar `archiveItemIds`), `brief` (text liber sau idee), `sound`: `{ mode: "original" } | { mode: "song", mediaId, startSec? }`.
- `GET /api/songs` → piesele ei disponibile ca sunet: media din galerie a căror fișă e `music_video` (titlul piesei din fișă sau din titlul upload-ului). Pe live: „5 minute”, „nu ne-am cunoscut”, „proastă”, „paranoia”.
- Agent nou `editor.pickMoments` (prin `agents/client.ts`, effort `medium`): primește pentru fiecare clip ales fișa video, transcrierea **cu timpi** (păstrează timpii din VTT la TikTok și YouTube), energia sunetului pe secundă și tăieturile de scenă (`analyzeVideo` din `video/segments.ts`) și 8 cadre cu timpul lor. Întoarce `moments` (`mediaId`, `start`, `end`, `reason` în română, de ex. „0:42–0:51: publicul cântă refrenul”) și 2–3 `variants` (`title`, ce momente, ordinea, durata 8–15 s, hook-ul din primele 2 secunde, `sound`: original sau piesa ei). Fallback fără cheie: alegerea de acum, după scor.
- Randare: `renderVertical` pe fiecare moment, lipire; pentru `sound.mode = "song"`: refrenul piesei (fereastra cu loudness susținut cel mai mare din fișierul piesei, dacă `startSec` lipsește), pus în locul sunetului original, cu fade in/out scurt, tăiat la lungimea clipului.
- Rezultatul jobului conține `moments` și `variants` (cu `mediaId` pentru fiecare variantă), ca Dennis să arate pasul „AI-ul a înțeles”. Fiecare variantă e `media` cu `description` = de ce, `sourceItems`, `parentMediaId`.

**Testează:** local, pe 2 clipuri (live-ul de la Expirat și un TikTok acustic): momentele alese au sens când te uiți la ele (verifică manual timpii), variantele sunt verticale, fără cadre negre, iar varianta cu „5 minute” are sunetul piesei, sincron și fără tăieturi bruște. Apoi pe live.

### 4. „Fă clipul” dintr-o idee (fluxul principal)

**Construiește:**
- `POST /api/planned-posts/:id/make-clip` → `{ jobId }`. Pașii jobului (vizibili în UI): „Aleg clipurile potrivite”, „Găsesc momentele”, „Tai variantele”.
  1. Alege 1–3 clipuri din galerie potrivite ideii: un apel Claude care primește ideea (titlu, script, format) și fișele video ale galeriei (`media.video_card`) și întoarce `mediaIds` cu motiv. Exemplu: ideea cu publicul de la Expirat → live-ul „5 minute” de la Expirat.
  2. Rulează pasul 3 (Reîmprospătare v2) pe ele, cu `plannedPostId`.
  3. Pune prima variantă în `suggestedRefreshMediaId`; toate variantele sunt `media` cu `plannedPostId` și `description` = de ce.
- Pe `PlannedPost` câmp opțional `suggestedSourceMediaIds` (+ motivul alegerii), ca Dennis să arate „am ales live-ul de la Expirat pentru că…”.
- Atașarea, caption-ul și publicarea există deja: verifică lanțul complet prin API pe live, pe o idee aprobată: make-clip → attach → `POST /api/planned-posts/:id/caption` → publish → postarea apare `posted` (simulat) în calendar. **Postarea publicată și aprobarea rămân în cont** (nu mai resetăm nimic): după test, adu ideea folosită înapoi la „de aprobat” și șterge media generată de test, ca planul juriului să fie întreg.

**Testează:** pe live, 2 idei diferite primesc clipuri diferite și potrivite. Lanțul complet merge în sub 2 minute.

### 5. Editor: sugestii automate

**Construiește:**
- `POST /api/tools/edit/suggest` `{ mediaId, plannedPostId? }` → `{ trim: {start, end}, crop: {x}, text: {value, position, preset}, reasons }`. Încadrarea: Claude estimează din 4–6 cadre unde e artista pe orizontală (0..1). Textul: hook-ul ideii (dacă vine dintr-o postare), scurt, în vocea ei; poziția nu acoperă fața. Trim: cel mai bun moment de 8–15 s (refolosește `editor.pickMoments` pe un singur clip).
- În `video/render.ts`: textul stă în zona sigură a TikTok/Reels (nu în ultimii ~20% de jos, nu peste butoanele din dreapta), se rupe pe 2 rânduri dacă e lung.

**Testează:** pe 3 clipuri cu artista în stânga, centru, dreapta: crop-ul sugerat o ține în cadru. Randarea cu sugestiile iese corect.

### 6. Copertă iese din aplicație

**Construiește:** șterge `POST /api/tools/cover`, jobul `cover.generate`, agentul `coverPrompts` și ce mai folosește doar copertă (Higgsfield și fal rămân doar dacă le mai folosește altceva). `CoverRequest` din contract rămâne până îl scoate Dennis din web. Scoate `higgsfield` din `LIVE_INTEGRATIONS` pe server (`ssh rambursuri-server '/srv/backstage/set-live.sh <lista>'`).

**Testează:** typecheck pe toate pachetele (inclusiv `apps/web`, care încă poate avea ecranul de copertă: dacă importă ceva șters, lasă tipul în contract și notează pentru Dennis).

### 7. Mesajul zilei, concertele și momentele importante

**Construiește:**
- Mesajul mascotei (`ASSISTANT_DAILY` + inputul lui): când un plan așteaptă review, mesajul trimite acolo („Ai 11 idei pentru «5 minute». Începe cu prima.”, `deepLink` spre review). Regenerează insight-ul pe live.
- Concertul de lansare „aproape:” din Club Expirat, 2 dec. 2026 (din postările ei: sursă și dată), adăugat în `shows`. Momentele importante pentru perioada planului (de ex. o lună de la „aproape:”, din `packages/core/src/rules`), vizibile în calendar.

**Testează:** pe live, Home arată mesajul nou, calendarul arată concertul și momentele.

---

## La final

1. Smoke test pe live: trece.
2. Parcursul de 3 minute prin API (`plan/22-plan-final-juriu.md`): toate endpoint-urile răspund cu date reale ale lui Holy Molly.
3. Scrie în `plan/23-frontend-dennis.md`, la „Ce e gata în backend”, endpoint-urile livrate, cu exemple de răspuns (copiate de pe live), ca Dennis să le lege în UI.
4. Raport scurt: ce e pe live, ce n-a încăput, costul total din `agent_runs` și creditele ScrapeCreators consumate.

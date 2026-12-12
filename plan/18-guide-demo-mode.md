# 18 · Guide: Demo mode (Romanian replica, 6teenmolly)

Brief for a new Claude Code session. Read `CLAUDE.md`, then this file. Reference screenshots of the real app: `demo-assets/capturi/` (taken with the demo artists, so the layout is right but the data isn't Molly's).

## Decision (12 Dec, evening)

The demo is a **standalone replica of the app's screens, all in Romanian, with 6teenmolly's data**. It is **not** an iframe of the live app.

- **Why:** the app screens are in English and belong to Dennis (`plan/19`). A replica can be fully in Romanian, shows no loading, sends nothing to the API, uses nothing up, and needs no change from Dennis.
- **What stays real:** the numbers (copied once from Molly's account on prod, each with its source and date), Molly's covers and videos, and the album cover. The live sign-up with Molly's handles is checked on prod separately (see "Before the mentor").
- **No Label step.** **No „Ideas your manager cut”** anywhere in the demo.

## Rules for the session

- Create only new files under `apps/web/app/demo/**` and `apps/web/components/demo/**`, plus static media under `apps/web/public/demo/**`. Touch nothing else.
- **No API calls** from the demo. Everything comes from one file: `apps/web/components/demo/data.ts`.
- Don't commit, push or deploy until the user says so. Then: `git pull --rebase`, `pnpm typecheck`, commit `A: demo mode …`, push, and deploy on prod with `ssh rambursuri-server 'cd /srv/backstage && ./infra/deploy.sh'`, only after the user's OK.
- Never print anything from `.env`.

## Who it's for (it drives every word)

A juror who has seen 300 projects in a row. They give each screen about 10 seconds.

- **One idea per screen.** Max 2 lines of body text on a card. If a line doesn't help understanding, cut it.
- **Plain Romanian words.** No jargon: no "rider", "pillar", "engagement", "insights", "dataRefs", "pipeline". Say "profilul tău", "ce postezi", "vizualizări", "din datele tale".
- **Every number shows where it comes from**, in small grey text under it: „TikTok · 12 dec”. **If we don't have a number, we don't show that card at all.** No "missing data" lines anywhere: a gap here means a demo account, not a bug, and it would only confuse the jury.
- **The juror must see we control what the app produces:** every post idea shows the one number it's based on and a small tag „Din datele tale”. Ideas are short, concrete and only use formats Molly already does.

## The player

- Route **`/demo`** (`apps/web/app/demo/page.tsx`, outside the `(app)` group, so no login). No gate: like `/dev` in the web app, it is a plain page, and it calls no API.
- Start screen: black, one button **„Pornește demo”**.
- Then a **phone frame 390×844**, centred on a black page, made for the Mac screen. The replica screens render inside it.
- Under the frame, one thin line: `4 / 15` + „Înapoi” · „Înainte”. **No captions.**
- **The presenter drives everything** (decided 12 Dec, 20:30): clicks the options and buttons inside the screens, types into the fields (each placeholder is the answer to type), and moves the pages. Nothing types or clicks itself. Only system work ticks on its own: the analysis, the plan being made, the AI covers. The tab bar works. Pages slide in (right going forward, left going back, zoom for a tab jump).
- Keys: `→` / `Space` next, `←` back, `P` pause, `Esc` exit; ignored while typing in a field. `/demo?step=N` opens at step N.
- All media for the next step is preloaded, so nothing loads on stage.
- Design: black and white, the tokens in `apps/web/app/globals.css`, SF Pro, the mascot (speaker). Copy the look of the real screens from the screenshots.

## Album and answers (invented for the demo, agreed with the user)

- **Album:** *Pretty Boy Music*, out **16 Jan 2027**. Cover: `demo-assets/cover-pretty-boy-music.jpg` (the user adds it). Note: „PBM” already appears in his Instagram release posts.
- **Single before the album:** *GIMME 2 WEEKS*, out **19 Dec 2026**. It's the title of his studio snippet from 13 Oct (14,7K views), so the plan can say „ai testat-o deja pe TikTok”.
- **Tracklist:** 1. PRETTY BOY · 2. GIMME 2 WEEKS · 3. SMART CASUAL · 4. 4 ACE · 5. LIKE A BOSS · 6. JOE BANANA · 7. NU DORM · 8. OUTRO.
- **The 5 onboarding answers:**
  1. Ce vrei în următoarele 3 luni? → **„Să lansez un album”**
  2. De cât timp faci muzică? → **„3–5 ani”**
  3. Ce lansezi? → **„Pretty Boy Music, 16 ianuarie”**
  4. Trei cuvinte despre tine → **„crud, fără filtru, făcut în FL”**
  5. Ce nu faci niciodată? → **„Dansuri și skit-uri”** (true in his data: none of his 37 posts is a dance or a skit)

## Molly's real data (read from the prod DB on 12 Dec, all `capturedAt` 2026-12-12)

Artist `6fb4bdab-1931-46ba-b4ce-e5a316ceb639`. Copy these into `data.ts` with their source. The full post list (37 posts with URL and cover) can be re-read from the prod DB via `ssh rambursuri-server` → `docker exec bckstage-postgres-1 psql -d bckstage`.

**Numbers:**

| What | Value | Source |
|---|---|---|
| Ascultători lunari Spotify | 6.398 | Spotify · 12 dec |
| Urmăritori TikTok | 3.511 | TikTok · 12 dec |
| Vizualizări TikTok, ultimele 7 zile | 6.891 | TikTok · 12 dec |
| Urmăritori Instagram | 1.976 | Instagram · 12 dec |
| Abonați YouTube | 240 | YouTube · 12 dec |

**Best songs (Spotify, with covers from `spotify_tracks`):** 1. Team grumblebee 83,3K · 2. Cabana 39,9K · 3. OVERLY 39,4K · 4. 6teenmolly Cypher Verse 19,9K · 5. Boss 18,9K.

**What he posts (TikTok + Instagram + YouTube, 37 posts):** din studio (FL Studio) 15 · sunete pe trend 8 · anunțuri de lansare 6 · cu prietenii 3 · videoclipuri 3 · poze 2. In the demo show 4 rows: „Din studio” 15, „Pe sunete populare” 8, „Anunțuri de lansare” 6, „Cu prietenii” 3.

**Best posts (thumbnails from `posts.cover_url`):**
1. Instagram, anunț PBM, 27 iun · 28,6K vizualizări
2. TikTok, din studio „Am ieșit din mașină”, 16 apr · 25,6K
3. TikTok, din studio „Overly overly overly”, 17 mar · 20,5K

**His voice (2 lines, from his captions):** „Scurt, în engleză și română amestecat, cu crew-ul tău (#rilist #vip). Arăți piesa direct din FL Studio, fără introducere.”

**YouTube videos (downloaded, `demo-assets/youtube/`):** NU MA RAM (7,3K vizualizări), OVERLY (4,2K), Everyday (2,3K).

## The 15 steps

Each step: **screen · what moves on its own · the Romanian text on screen**. Keep the text exactly this short.

1. **Start** · the mascot appears · „Backstage” / „Managerul tău de marketing.”
2. **Conturi și întrebări** · the handles type themselves in: TikTok and Instagram `6teenmolly`, YouTube `@6teenmolly-p1r`, Spotify link. Then the 5 answers above get picked, about 0.6 s each · title „Conectează-ți conturile”, footnote „Citim doar ce e public. Nu postăm nimic fără tine.”
3. **Analiza** · 4 lines tick, 0.5 s each: „Citim postările tale” · „Numărăm vizualizările” · „Vedem ce merge” · „Scriem profilul”.
4. **Profilul tău** · slow scroll · sections: „Cine ești” (2 lines), „Ce postezi” (formats, %), „Cele mai bune postări” (3 thumbnails with views and date), „Nu faci niciodată” (dansuri, skit-uri).
5. **Azi** · nothing moves · the mascot's tip of the day: „Azi: 15 secunde din *GIMME 2 WEEKS*, din FL Studio.” · the post for today · 3 numbers with source and date.
6. **Plan nou** · the wizard fills itself: „Lansare” → „Album” → „Pretty Boy Music” → „16 ianuarie” → „Fă-mi planul”. Then one question from the manager: „Scoți un single înainte de album?” → „Da: *GIMME 2 WEEKS*, 19 decembrie.”
7. **Planul se face** · 4 lines tick, 0.6 s each: „Citim profilul tău” · „Alegem idei din postările tale” · „Le punem în calendar” · „Verificăm că ți se potrivesc”.
8. **Ideile** · cards like the real review screen, `1 din 6`. Auto: accept, accept, reject with the reason „Prea devreme”, accept. Each card follows the format below.
9. **Postarea de azi** · Molly's vertical clip plays, the description is already written, the box gets ticked, „Publică” is pressed → „Publicat pe TikTok” (small grey: „cont de test”).
10. **Cifrele tale** · Best songs with real Spotify covers and streams, then a bar chart „Vizualizări pe postare” with his real TikTok posts of the last 3 months (date + views from `posts`). No growth-over-time chart: prod has only one day of follower history (12 dec). Every number has its source and date.
11. **Calendar** · December–January with the release dates marked: single 19 Dec, album 16 Jan, Spotify pitch, pre-save.
12. **Clipuri din videoclipuri** · 3 vertical clips cut from Molly's YouTube videos · „Clipuri noi din videoclipurile pe care le ai deja. Nu trebuie să filmezi.”
13. **Copertă** · the real album cover + 3 AI variants, each labelled „Făcut cu AI”.
14. **Editor** · trim → crop 9:16 → the text „GIMME 2 WEEKS · 19 dec” appears on the clip.
15. **Profil** · connected accounts: TikTok, Instagram, YouTube, Spotify with Molly's handles; a separate row „Publicare: TikTok (cont de test)”.

## Post ideas (step 8)

Each card has exactly 4 lines:

- **Title**, max 4 words.
- **Ce filmezi**, one line.
- **De ce**, one line with one real number.
- The tag **„Din datele tale”** + the source and date of that number.

Ideas (numbers are real, from the table above):

1. **Refrenul, din FL** · Ce filmezi: 15 secunde din *GIMME 2 WEEKS*, ecranul din FL Studio. · De ce: cel mai văzut clip al tău e din studio, 25,6K (TikTok · 16 apr).
2. **Data albumului** · Ce filmezi: coperta și data, 16 ianuarie. · De ce: anunțul PBM e postarea ta cea mai văzută pe Instagram, 28,6K (27 iun).
3. **Cu crew-ul** · Ce filmezi: tu și prietenii, piesa pe fundal, 10 secunde. · De ce: clipul cu @ilyydavid a avut 13,7K (TikTok · 21 mar).
4. **OVERLY, clip nou** · Ce filmezi: nimic, tăiem 15 secunde din videoclipul OVERLY. · De ce: OVERLY are 39,4K ascultări pe Spotify.
5. **Single-ul a ieșit** · Ce filmezi: „OUT NOW” cu coperta, ca la ultima lansare. · De ce: „OUT NOW” din 24 oct a avut 12,1K (TikTok).
6. **Ziua albumului** · Ce filmezi: un clip din studio cu „PBM out now”. · De ce: clipurile din studio sunt 15 din cele 37 de postări ale tale.

Idea 4 is the one rejected with „Prea devreme” in the auto-play.

## Media to prepare (in `demo-assets/`, copied to `public/demo/` compressed)

- [x] `cover-pretty-boy-music.jpg` (464×460).
- [x] `clip-azi.mp4`: 576×1024, 18,7 s, H.264. It carries a TikTok „@6teenmolly” watermark; fine for the demo.
- [x] Molly's 3 YouTube videos, downloaded (720p) in `demo-assets/youtube/`. They are **AV1**: when ffmpeg cuts the 3 vertical 15–20 s clips (step 12) and the editor clip (step 14), re-encode to **H.264** (`-c:v libx264 -crf 26 -preset veryfast -c:a aac`), so every browser plays them.
- [ ] 3 AI cover variants for Pretty Boy Music: generated with the app's cover tool, then saved in `demo-assets/`.
- [x] Spotify covers of his top 5 songs and thumbnails of his 3 best posts: `demo-assets/thumbs/` (downloaded on 12 Dec, because the TikTok/Instagram links expire).
- **Decided:** the demo media goes into git under `apps/web/public/demo/` (the user agreed), each file compressed under 3 MB.

## Before the mentor

- [x] Molly's analysis ran on prod on 12 Dec at 17:04, so a real sign-up with his handles is instant until 13 Dec 17:04. After that, run it again.
- [x] `sync-accounts` is fixed on prod (commit 9552f25): a Zernio connection goes to `publish_handle` and keeps Molly's read handle. Connecting the user's TikTok is safe.
- [x] `DEMO_MODE` is on on prod (`/dev` and `/api/demo/*` answer 200).
- [ ] Two full runs of `/demo` in a row on prod, with no errors.

## Done when

- [ ] `/demo` → „Pornește demo” → 15 steps, each instant; `→`, `←`, `P` and `Esc` work.
- [ ] Every word on screen is Romanian, short and plain.
- [ ] Every number has its source and date; nothing is made up.
- [ ] No API calls from `/demo` (check the network tab).
- [ ] `pnpm typecheck` and `cd apps/web && NEXT_DIST_DIR=.next-prod pnpm exec next build` pass.
- [ ] Screenshots of all 15 steps at 1440×900, checked with Read and shown to the user.

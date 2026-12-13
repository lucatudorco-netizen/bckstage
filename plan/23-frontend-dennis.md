# 23 · Frontend pentru Dennis: ce construiești pe funcționalitățile noi (13 dec)

Luca face backend-ul după `guide.md` (rulează într-o sesiune separată, cu deploy pe live după fiecare pas). Tu faci tot ce se vede în `apps/web`. Ce urmează e **ce** trebuie să arate ecranele; **cum** arată decizi tu. Parcursul juratului e în `plan/22-plan-final-juriu.md`.

## Principiu

Nu mai există aplicație demo. Juriul intră din „Intră ca juriu” direct în contul real al lui Holy Molly. În 3 minute trebuie să înțeleagă patru lucruri: **te cunoaște**, **îți spune ce să postezi**, **îți face clipul din arhiva ta**, **publici dintr-un click și vezi ce a mers**.

## De făcut imediat (nu depind de backend)

1. **Scoate `/dev`** (`app/dev/**`) și orice buton sau link spre el. Scoate `DemoPersona`/`useDemoLogin`/`api.demo` din web (endpoint-ul `POST /api/demo/:persona` dispare).
2. **Scoate Copertă:** cardul din Unelte și ecranul `app/(app)/tools/cover/**` (endpoint-ul dispare la pasul 6 din ghid).
3. **Unelte cu două intrări mari și clare**, apoi Biblioteca:
   - **Reîmprospătează** (AI): „Clipuri noi din video-urile tale. Alegi clipurile, AI-ul găsește momentele, taie și pune piesa ta.”
   - **Editează** (manual): „Taie, recentrează pe tine, pune text.”
   - „Clipuri din video-urile tale” și ecranul separat de clipuri scurte se unesc în Reîmprospătează.
4. **Cardurile de bun venit** (`components/home/JuryWelcome.tsx`): câte unul pe fiecare din cele patru lucruri, fiecare cu un buton „Încearcă” care duce acolo (profil, review, Reîmprospătează, Statistici). Fără mențiuni despre „demo”. Rândul despre publicarea simulată rămâne, scurt și onest.

## Pe endpoint-urile noi (le leagă când apar pe live)

### Galeria (pasul 2 din ghid)
`GET /api/media` aduce pe fiecare clip `title`, `label`, `thumbUrl`, `sourcePlatform`, `views` (cu sursă și dată). Arată titlul și eticheta pe fiecare tile, cu thumbnail; vizualizările cu `SourceBadge`. Rândurile YouTube eșuate nu mai vin.

### Reîmprospătează (pasul 3)
Un flux în 4 pași:
1. **Alege sursa:** grila galeriei, selecție multiplă (1–5). Dacă vii dintr-o idee, clipurile sugerate sunt deja bifate.
2. **Sunet:** „Sunetul original” sau o piesă de-a ei (`GET /api/songs`).
3. **AI-ul lucrează:** `POST /api/refresh` cu `mediaIds`, `brief`, `sound` → `{ jobId }`; pașii jobului din `GET /api/jobs/:id`. Când e gata, `result.moments` (fiecare cu `reason`, de ex. „0:42–0:51: publicul cântă refrenul”) arată **ce a înțeles AI-ul**: e partea care vinde aplicația, merită un loc vizibil.
4. **Variante:** 2–3 clipuri verticale (`result.variants`, fiecare cu `mediaId`, titlu și de ce). Alegi una → se atașează la postare sau rămâne în galerie.

### „Fă clipul” dintr-o idee (pasul 4)
Pe o idee aprobată (review și pagina postării), buton **„Fă clipul”** → `POST /api/planned-posts/:id/make-clip` → `{ jobId }`. Arată de ce a ales clipurile (`suggestedSourceMediaIds` + motiv), apoi variantele ca la Reîmprospătează. După alegere: caption (`POST /api/planned-posts/:id/caption`), apoi Publică. E fluxul principal pentru juriu: trebuie să se vadă din review fără căutat.

### Editează (pasul 5)
La deschiderea unui clip, `POST /api/tools/edit/suggest` → `{ trim, crop: {x}, text: {value, position, preset}, reasons }`. Editorul pornește cu sugestiile deja aplicate (încadrarea pe ea, textul din hook-ul ideii) și artistul doar ajustează: trim, recentrare, text (poziție, stil). Randarea rămâne `POST /api/tools/edit`.

### Azi și Calendar (pasul 7)
Mesajul mascotei trimite la planul de aprobat când există. Calendarul arată concertul din Expirat și momentele importante (vin din `GET /api/calendar`, fără schimbări de UI dacă tipurile existente le acoperă).

## Ce e gata în backend

(Completează sesiunea lui Luca pe măsură ce livrează: endpoint, exemplu de răspuns de pe live.)

### Pasul 1 · Intrările demo au ieșit (pe live)
- `POST /api/demo/:persona` și `POST /api/dev/scenario/:id` dau **404**. Artiștii demo, utilizatorii lor și casa de discuri demo sunt șterși de pe live. Rămâne doar `POST /api/jury`.
- `DemoPersona`, `DevScenario`, `DemoResponse` sunt încă în contracte (le scoți tu din web, apoi le scot și eu).

### Pasul 2 · Galeria: fiecare clip spune ce e (pe live)
`GET /api/media` → pe fiecare clip, câmpuri noi (toate opționale în contract):
- `title` („5 minute · live la Expirat”), `label` („Live · Expirat”), `song` (piesa ei, sau `null`), `sourcePlatform` (`youtube` / `tiktok` / `instagram` / `upload`)
- `views`: `Metric` (valoare + `source` + `capturedAt`), de pe postarea ei de unde vine clipul. Arată-l cu `SourceBadge`. `null` când clipul nu vine dintr-o postare.
- `thumbUrl`: `/api/media/:id/thumb` (JPEG, cadru de la ~1 s). Merge direct în `<img>`.
- `videoCard`: ce se întâmplă în clip (`hook`, `whatHappens`, `spoken` cu vers citat exact, `songMoment`, `format`…). Bun pentru „AI-ul a înțeles”.

Exemplu de pe live (prescurtat):
```json
{
  "id": "379b62c2-9c72-431f-bd5e-c587d67ee90f",
  "kind": "archive",
  "url": "/api/media/379b62c2-9c72-431f-bd5e-c587d67ee90f/file",
  "durationSec": 165.187, "width": 1280, "height": 720,
  "title": "5 minute · live la Expirat",
  "label": "Live · Expirat",
  "song": "5 minute",
  "sourcePlatform": "youtube",
  "views": { "value": 51692, "delta7d": null, "source": "youtube_api", "capturedAt": "2026-12-13T02:54:20.068Z" },
  "thumbUrl": "/api/media/379b62c2-9c72-431f-bd5e-c587d67ee90f/thumb",
  "videoCard": {
    "format": "concert",
    "hook": "Scena cu „aproape:” proiectat pe zidul de cărămidă și publicul cu telefoanele ridicate.",
    "spoken": "«Dacă 5 minute o să mai fim și doar 5 minute mă mai ai»",
    "songMoment": "Refrenul de la 0:36, repetat la 1:31 și în final la 2:15."
  }
}
```
Pe live sunt 21 de clipuri, toate cu titlu, etichetă și thumbnail (6 TikTok, 6 Instagram, 9 YouTube urcate, inclusiv cele 6 videoclipuri oficiale). `GET /api/archive` nu mai întoarce rânduri eșuate (0 pe live).

### Pasul 3 · Reîmprospătează v2 (pe live)
**Sunete:** `GET /api/songs` → piesele ei care pot fi puse peste clip (videoclipurile ei oficiale din galerie, câte unul pe piesă):
```json
{ "items": [
  { "mediaId": "80e7d18d-7dd9-45d7-b864-46d1539d596c", "song": "5 minute", "title": "5 minute · videoclip oficial", "durationSec": 162.053, "thumbUrl": "/api/media/80e7d18d-7dd9-45d7-b864-46d1539d596c/thumb" },
  { "mediaId": "479befe1-5028-4f57-aa46-6129a8adf176", "song": "nu ne-am cunoscut", "...": "..." }
] }
```
Pe live: 5 minute, am ajuns, ascunsă, nu ne-am cunoscut, paranoia, proastă.

**Pornire:** `POST /api/refresh` (câmpuri noi, toate opționale; `count` rămâne obligatoriu, 1–5, AI-ul face 2–3):
```json
{
  "count": 3,
  "mediaIds": ["379b62c2-9c72-431f-bd5e-c587d67ee90f", "072f5c15-fe84-47f7-bbfa-6d77fbd0e88b"],
  "brief": "Publicul de la Expirat cântă refrenul din 5 minute",
  "sound": { "mode": "song", "mediaId": "80e7d18d-7dd9-45d7-b864-46d1539d596c" }
}
```
`sound` = `{ "mode": "original" }` sau `{ "mode": "song", "mediaId", "startSec"? }` (fără `startSec` refrenul se găsește singur). → `202 { "jobId" }`. Durează ~50–60 s.

**Rezultat:** `GET /api/jobs/:id` → pașii („Mă uit la clipuri și aleg momentele”, „Tai 3 variante”, „Le salvez în biblioteca ta”), apoi `result` (tipul `RefreshResult` din contract):
```json
{
  "mediaIds": ["ecbe96b4-…", "2a8e7727-…", "16694c2b-…"],
  "moments": [
    { "mediaId": "379b62c2-…", "start": 135, "end": 146, "reason": "2:15–2:26: ultimul refren, «Dacă cinci minute o să mai fim». Sunetul trupei scade mult, rămân vocile din sală." },
    { "mediaId": "379b62c2-…", "start": 91, "end": 97, "reason": "1:31–1:37: al doilea refren, «Dacă 5 minute o să mai fim și doar 5». Cadru apropiat cu ea la microfon, cel mai puternic sunet din clip." }
  ],
  "variants": [
    {
      "mediaId": "ecbe96b4-…",
      "title": "Publicul cântă ultimul refren",
      "why": "Arată exact ce cere brief-ul: oamenii de la Expirat știu refrenul și îl cântă.",
      "hook": "Trupa se oprește aproape de tot și se aude sala cântând «Dacă cinci minute o să mai fim».",
      "momentIndexes": [0],
      "durationSec": 11,
      "sound": { "mode": "original", "mediaId": null, "song": null }
    },
    { "title": "Sala de la Expirat pe 5 minute", "durationSec": 15, "sound": { "mode": "song", "mediaId": "80e7d18d-…", "song": "5 minute" }, "…": "…" }
  ]
}
```
- `moments[].reason` e partea „AI-ul a înțeles”: începe mereu cu intervalul (m:ss–m:ss). Versurile din «» sunt copiate exact din transcriere.
- Fiecare variantă e un `Media` în galerie (`kind: "refresh"`, `title` = titlul variantei, `label` „Clip nou · cu «5 minute»” sau „Clip nou · sunet original”, `description` = de ce, `parentMediaId`, `sourceItems` = id-urile clipurilor sursă). Verticale 1080×1920, 8–15 s, fără cadre negre, volum egalizat.
- **Variantele nu se atașează singure la postare** (altfel ar pleca toate trei la publicare). Alegerea = `PATCH /api/planned-posts/:id` cu `{ "mediaIds": ["<varianta aleasă>"] }`, ca înainte.
- Exemplul de mai sus e din testul de pe live; media de test a fost ștearsă după.

### Pasul 4 · „Fă clipul” dintr-o idee (pe live)
`POST /api/planned-posts/:id/make-clip` → `202 { "jobId" }` (merge pe orice idee care nu e publicată/respinsă; dacă rulează deja unul pentru idee, primești același `jobId`). ~30–60 s.
- Pașii jobului: „Aleg clipurile potrivite” (după ce termină devine de ex. „Am ales „5 minute · live la Expirat””), „Găsesc momentele”, „Tai variantele”.
- `result` = ca la Reîmprospătează (`moments`, `variants`, `mediaIds`) + `sources` (ce clipuri a ales și de ce) + `plannedPostId`:
```json
"sources": [
  { "mediaId": "379b62c2-9c72-431f-bd5e-c587d67ee90f", "reason": "Live-ul cu «5 minute» de la Expirat, cu trupa și publicul care filmează, din care se poate tăia un fragment nou cu refrenul de la 1:31 sau 2:15." }
]
```
- Pe postare (`GET /api/planned-posts/:id`, `GET /api/timelines/:id`): `suggestedSourceMediaIds` (string[]) și `suggestedSources` (`[{ mediaId, reason }]`) pentru „am ales live-ul de la Expirat pentru că…”, plus `suggestedRefreshMediaId` = prima variantă.
- Lanțul complet testat pe live (ideea „«5 minute» live din Expirat, cu publicul”): make-clip 51 s → `PATCH` cu varianta → `POST /api/planned-posts/:id/caption` → `POST /api/planned-posts/:id/publish` cu `{ "tiktok": { "contentPreviewConfirmed": true, "expressConsentGiven": true } }` → postarea apare `posted` în calendar (simulat, `example.com/demo/...`). După test am adus ideea înapoi la „de aprobat” și am șters media de test.
- Două idei diferite primesc clipuri diferite: live-ul de la Expirat pentru ideea cu publicul; pentru „Din culise: de ce telefonul pe stativ”, clipul ei vorbind la cameră + videoclipul «5 minute», cu piesa peste două dintre variante.

### Pasul 5 · Editor: sugestii (pe live)
`POST /api/tools/edit/suggest` `{ "mediaId", "plannedPostId"? }` → răspuns direct (nu job), **15–30 s** prima dată (pune un loading), apoi din cache 30 min:
```json
{
  "mediaId": "379b62c2-9c72-431f-bd5e-c587d67ee90f",
  "trim": { "start": 91, "end": 104.5 },
  "crop": { "x": 0.42 },
  "text": { "value": "5 minute, live din Expirat", "position": "bottom", "preset": "clean" },
  "reasons": {
    "trim": "1:31–1:44: al doilea refren, cea mai mare energie, cu sala și telefoanele ridicate la 1:36.",
    "crop": "În cadrul larg de la 1:36 ea stă la microfon puțin la stânga centrului.",
    "text": "Hook-ul din idee, jos peste public, ca să nu acopere fața ei și „aproape:” de pe zid."
  },
  "source": "ai"
}
```
`trim`/`crop`/`text` au exact forma din `EditRequest`, deci le poți trimite direct la `POST /api/tools/edit`. `source: "rules"` = fără AI (încadrare pe mijloc, text din idee). Textul randat stă acum în zona sigură TikTok/Reels (nu în ultimii ~22% de jos, nu sub butoanele din dreapta) și se rupe pe rânduri.

### Pasul 6 · Copertă a ieșit
`POST /api/tools/cover` dă **404**, jobul și agentul nu mai există. `CoverRequest` și tipul de job `cover.generate` rămân în contract până scoți ecranul din web.

### Pasul 7 · Azi și Calendar (pe live)
- `GET /api/home` → `mascotMessage`: `{ "text": "Ai 11 idei pentru «5 minute». Începe cu prima, ca planul să fie gata de postat.", "deepLink": "/timeline/dca4a3c1-eb3e-4e33-8488-b492e866a961/review" }`. Cât timp un plan așteaptă review, mesajul trimite acolo.
- `GET /api/calendar?from=2026-11-28&to=2027-01-12` aduce, pe lângă postări, `key_moment`-uri: 2 dec. „Concert la Club Expirat, București”, 19 dec. „O lună de la „aproape:””, 2 ian. „O lună de la concertul din Club Expirat”. Tipurile existente le acoperă.
- `GET /api/shows` → concertul are câmp nou opțional `source` (postarea ei care l-a anunțat): `{ "postId": "…", "platform": "tiktok", "url": "https://www.tiktok.com/@holymollyguacamolly/video/7711759802543754518…", "postedAt": "2026-11-24T…", "text": "Hai la conceeert➕🤣😘  2 decembrie, Club Expirat, bilete la mine in bio si pe iabilet.ro" }`. Arată-l cu `SourceBadge`.
- Planul juriului e din nou întreg: toate cele 11 idei sunt „de aprobat” (cineva le aprobase pe toate la 05:22 în timpul unui test).

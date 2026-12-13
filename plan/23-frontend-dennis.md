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

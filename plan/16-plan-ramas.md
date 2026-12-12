# 16 · Planul rămas (12 dec, seara)

Predare: **13 dec, 10:00**. Se lucrează în trei fire în paralel. Fiecare are fișierele lui, ca să nu ne călcăm pe picioare.

| Cine | Ce face | Unde |
|---|---|---|
| **Track A (Luca + Claude)** | A1 modul live pe server, A2 cardurile „Best songs” în Analytics, apoi A3 ecranul Content refresh | `apps/web/**`, `.env` pe server, `infra/` |
| **Track B (Dennis + Claude)** | B1 Content refresh (backend), B2 datele pentru „Best songs”, B3 bug-urile din `plan/14` și ce pică în live | `apps/api`, `apps/worker`, `packages/core` |
| **Luca** | Testează live pe telefon și Mac funcțiile existente; trimite ce nu merge | bck.atlas-scales.ro |

Scoase din scope: timeline de tip album; termenele calculate înapoi de la lansare (R−7 etc.). Rămân bonus.

---

## Track B: task-urile lui Dennis

### B1 · Content refresh (prioritatea 1)

**Ce vrea produsul:** când artistul n-are timp să filmeze, aplicația folosește arhiva lui (music videos de pe YouTube, postările vechi de pe TikTok/IG, clipuri de la concerte urcate de el) și generează clipuri scurte noi, gata de postat, care intră în plan.

**Ce trebuie construit:**
1. **Arhiva:** un tabel cu videoclipurile artistului, fiecare cu sursa (`youtube` / `tiktok` / `instagram` / `upload`), URL-ul original, durata, vizualizările, data și fișierul local după download.
2. **Importul (job):** aduce videoclipurile din conturile conectate (YouTube Data API pentru listă; download-ul cum crezi, de ex. `yt-dlp` în imaginea worker-ului, sau prin ScrapeCreators/Apify dacă dau URL-uri media). Clipurile de la concerte vin prin upload-ul existent, marcate ca arhivă. **În demo:** importă câteva clipuri generate cu ffmpeg sau din fixtures, ca fluxul să meargă fără chei.
3. **Generarea (job):** din 2+ surse din arhivă face N clipuri 9:16 (montaj din momentele cele mai bune; poți refolosi keyframes și auto-shorts din `pipelines/videoEdit.ts`), fiecare cu o descriere scurtă: „Refresh: Beton live la Arenele Romane + refrenul din videoclip”. Rezultatul e media nouă de tip `refresh`.
4. **Legătura cu planul:** o postare din plan poate primi un clip de refresh în loc de filmare nouă. Ideal: planner-ul propune singur un refresh când artistul a ratat zile sau are o săptămână plină.

**Contractul pe care îl aștept în UI.** Pune-l primul, cu stub-uri, ca să pot face ecranul în paralel; numele le alegi tu, dar anunță-mă dacă diferă:
- `GET /api/archive` → `{ items: ArchiveItem[] }`, cu `ArchiveItem = { id, source, title, url, thumbUrl, durationSec, views: Metric | null, publishedAt, status: "listed" | "downloading" | "ready" | "failed", mediaId | null }`
- `POST /api/archive/import` → `{ jobId }`, cu pași de progres (listez conturile → descarc → gata)
- `POST /api/archive/upload`, sau `POST /api/media` cu `kind=archive`, pentru clipurile de la concerte
- `POST /api/refresh` cu `{ archiveItemIds?: string[], count: 1..5, plannedPostId?: string }` → `{ jobId }`; rezultatul jobului e o listă de `Media` cu `kind: "refresh"` și `sourceItems: ArchiveItem["id"][]`
- `MediaKind`: adaugă `"refresh"` (aditiv)
- opțional: `CalendarItem` sau `PlannedPost` primește `suggestedRefreshMediaId`

### B2 · Datele pentru „Best songs” (prioritatea 2)

Câmpul e deja în contract: `Analytics.topSongs` (opțional), în `packages/core/src/contracts/api.ts`. Fiecare piesă are `title`, `releaseTitle`, `coverUrl`, `metric` (`streams` / `views` / `plays`), `value`, `delta7d`, `platform`, `url`, `source` și `capturedAt`.
- Sursa: ce găsești cel mai sigur. De exemplu YouTube (music videos sortate după vizualizări, thumbnail ca fallback de copertă), sau ScrapeCreators/Apify pentru Spotify (top tracks + artwork).
- În demo: 3 piese pe fiecare artist demo, cu coperți generate sau din fixtures și `source: "demo"`.
- Regula de bază rămâne: fiecare cifră are sursă și dată, iar când lipsește o spunem.

### B3 · Bug-uri și modul live

- Lista din `plan/14-de-la-track-a.md`, secțiunea „Teste cap-coadă”. Cele mai importante: sync-ul conturilor marchează platforme neconectate, motivul respingerii se pierde, contul nou n-are `dataGaps`.
- Pe măsură ce pornesc integrările live pe server (A1), notez în `plan/14` ce pică, cu request-ul și răspunsul. Tu repari în codul integrărilor.

---

## Track A: ce facem noi

- **A1 · Modul live pe server.** Cheile din `.env` se copiază pe server (fără afișare), iar `LIVE_INTEGRATIONS` se pornește pe rând: Claude → ScrapeCreators/Apify/YouTube → Higgsfield → Zernio. Fiecare se testează cu un cont real, iar costul se urmărește după fiecare pas (bugetul Claude e ~$100). Webhook-ul Zernio: `https://bck.atlas-scales.ro/api/webhooks/zernio`.
- **A2 · Cardurile „Best songs”** în Analytics: 1-2 carduri cu coperta mare, titlul, cifra, sursa și data. Citesc `topSongs` și au stare goală când câmpul lipsește.
- **A3 · Ecranul Content refresh** (după contractul B1): arhiva în Tools, importul, generarea, „folosește în postarea de azi” și sugestia din Today.

## După ce se termină firele

1. Test cap-coadă live, pe telefon.
2. **Artistul real** (avem acordul lui): contul lui pe site-ul live, tot fluxul cu date reale. Dennis reglează agenții dacă ideile nu sună a el. Salvăm contul ca scenariu în `/dev`, ca rezervă pentru prezentare.
3. Prezentarea: README cu „Built with”, acces la repo pentru juriu, scenariul de 60 de secunde, video de rezervă.

## Reguli de lucru (până la predare)

- Commit-uri mici, cu prefix (`A:` / `B:`), și `git pull --rebase && pnpm typecheck` înainte de push.
- **Deploy:** îl face Track A, la puncte stabile, cu `ssh … ./infra/deploy.sh`. Dennis anunță când are ceva de urcat. Un deploy înseamnă câteva minute de restart, iar Luca e anunțat înainte, ca să nu fie în mijlocul unui test.
- Cheile noi se pun doar în `.env` (local și pe server), niciodată în chat sau în git. Pe server sunt deja chei VAPID și `ZERNIO_WEBHOOK_SECRET`: folosește aceleași local.

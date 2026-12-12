# 06 — Cum lucrăm în paralel fără să ne încurcăm

Flow-urile sunt legate: onboarding-ul dă persona, timeline-ul dă postări, postările ajung în calendar, din calendar ajung la Daily, Daily trimite la Tools, iar publicarea alimentează Analytics. Dacă fiecare flow ar aștepta după cel dinainte, am lucra pe rând. Planul de mai jos elimină așteptarea.

## Principiul

**Flow-urile nu vorbesc între ele direct. Vorbesc doar prin trei lucruri, toate definite în P0, înainte să începem:**

1. **Starea din baza de date:** tabelele și statusurile (în special `planned_posts.status`).
2. **Contractele API:** schemele Zod din `packages/core/src/contracts`.
3. **Fișierele media:** referite prin `mediaId`.

Dacă aceste „îmbinări” sunt fixate și umplute cu date de la început, fiecare flow se poate construi ca și cum cel dinainte ar fi deja gata. Datele pe care le-ar produce el există deja în seed.

## Îmbinările dintre flow-uri

| Legătura | Ce trece dintr-o parte în alta | Cine produce | Cine consumă | Cum e simulată până e gata |
|---|---|---|---|---|
| Onboarding → toate | `artists` + `personas.sheet` (PersonaSheet) + `social_accounts` | persona.build (B) | Home, Timeline, Critic, Profile | Fiecare artist demo are deja o persona în seed |
| Timeline → Calendar | `planned_posts` cu status `pending_artist` → `approved` | timeline.generate (B) + Review (A) | Calendar, Home | Seed-ul are timeline-uri în fiecare stare |
| Generating ↔ artist | `timelines.status = needs_input` + `pipeline_questions` | pipeline (B) | ecranul Generating (A) | **Pipeline simulat** în worker: trece prin stări cu output din fixture |
| Calendar → Daily | `planned_post` `approved` cu data de azi | reguli + seed | Post today (A) | Seed-ul pune mereu o postare „azi”, relativ la data curentă |
| Daily ↔ Tools | `mediaId` + `?return=/post/[id]`. Tools creează `media` nou cu `parent_media_id` | Tools (A UI, B ffmpeg) | Post today | Job-ul `video.edit` stub copiază fișierul și marchează job-ul gata |
| Daily → publicare | `publish_jobs` per platformă | post.publish (B) | Post today, Calendar | Provider-ul `demo` întoarce „posted” + un URL fals după 2s |
| Publicare → Analytics | `posts` + `metric_snapshots` | analytics.daily (B) | Analytics, Home, Label | 30 de zile de snapshot-uri în seed |
| Toate → casa de discuri | agregări peste artiști | servicii de label (B) | Label admin (A) | Roster cu 8 artiști în seed |

## Coloana vertebrală: statusul unei postări

Aproape toate flow-urile se leagă prin aceeași entitate: postarea planificată. Fiecare flow mută statusul și nimic altceva.

```mermaid
stateDiagram-v2
  [*] --> proposed: Agent 3 (planner)
  proposed --> rejected_by_critic: critic
  proposed --> pending_artist: critic approves
  pending_artist --> approved: artist Accept (Review)
  pending_artist --> rejected: artist Reject + reason
  approved --> media_ready: upload / Tools export (Daily)
  approved --> missed: day passed (reminders)
  missed --> approved: Move to tomorrow
  media_ready --> publishing: Approve & Publish
  publishing --> posted: provider OK
  publishing --> media_ready: provider error (retry)
  posted --> [*]: Analytics reads stats
```

Regula: un ecran sau un job **citește un status și scrie următorul status**. Nu știe cine a scris statusul dinainte.

## Ce face P0 în plus, ca să nu așteptăm (o face Dennis, primul)

1. **Toate contractele și schema DB, complete și înghețate.** După P0 doar le extindem (câmpuri opționale), nu le schimbăm.
2. **Toate endpoint-urile există de la început, ca stub-uri.** Fiecare rută din `02-arhitectura.md` răspunde deja cu forma corectă, cu date din seed. Track A lucrează pe API-ul real din primul minut. Track B înlocuiește interiorul stub-urilor unul câte unul, fără să schimbe forma. Nimic nu se „leagă” la final.
3. **Scenariile de dezvoltare:** stări gata făcute, în care sari direct (vezi tabelul de mai jos). Pagina `/dev` are un buton pentru fiecare; butonul resetează artistul demo în starea aceea.
4. **Pipeline-ul simulat:** în worker, `timeline.generate`, `persona.build`, `video.edit`, `post.publish` și `caption.generate` au handler-e stub. Trec prin aceleași stări ca cele reale, cu întârzieri realiste și output din fixture. Inclusiv o oprire în `needs_input` cu o întrebare. Ecranele de loading și pop-up-urile se construiesc pe ele.
5. **Kit-ul de componente comune:** `SourceBadge`, `PostCard`, `StatCard`, `PersonaSheetView`, `BottomAction`, `JobProgress`. Toate ecranele arată la fel, oricine le construiește.

### Scenariile `/dev`

| ID | Artist | Starea | Pentru cine e util |
|---|---|---|---|
| `fresh` | trap | cont nou, fără persona și conturi | A: onboarding |
| `onboarded` | trap | persona gata, fără timeline | A: home gol, wizard |
| `needs-input` | trap | timeline oprit cu o întrebare | A: pop-up în Generating |
| `review` | trap | 8 postări `pending_artist` + 3 respinse de critic | A: Review |
| `today` | pop | postare `approved` azi, fără media | A: Post today |
| `media-ready` | pop | postare cu video editat + descriere | A: publicare |
| `posted` | pop | 12 postări publicate cu statistici | A: Analytics |
| `missed` | folk | zi ratată + reminder | A: calendar, notificări |
| `label` | — | casa cu 8 artiști, radar | A: Label admin |

Track B folosește aceleași scenarii ca input pentru teste. Exemplu: „rulează criticul real pe postările din `review` și compară”.

## Cum lucrează fiecare, oră cu oră

Nimeni nu așteaptă după celălalt. Coloanele sunt independente; la punctele de sincronizare doar testați împreună.

| Ore | Track A (tu) | Track B (Dennis) | Ce se schimbă pentru celălalt |
|---|---|---|---|
| 0-1,5 | Schițe în Claude Design (Home, Day sheet, Review, Rider, Calendar) | P0 (Dennis) | La final, amândoi aveți aplicația care merge pe stub-uri și designul aprobat |
| 1,5-4 | A1 Landing + demo, A3 Home, A4 Calendar (pe stub-uri) | B1 Auth reală + demo; B2 Ingest | Login-ul real înlocuiește sesiunea stub. A nu schimbă nimic |
| 4-7 | A2 Onboarding, A5 Wizard/Generating/Review (pe pipeline-ul simulat) | B3 persona reală; B4 pipeline-ul real de timeline + critic | Pipeline-ul real înlocuiește simularea: aceleași stări, alt conținut |
| **~7** | **Sincronizare 1:** onboarding → timeline → review → calendar cap-coadă, cu agenți reali | | |
| 7-12 | A6 Post today (upload → descriere → publicare demo) | B5 Reguli + reminders + push; B6 Zernio + publicare reală | Provider-ul real înlocuiește `demo` când există cheia |
| **~12** | **Sincronizare 2:** o postare reală publicată din aplicație | | |
| 12-16 | A7 Analytics + Profile, A8 Label, A9 Tools UI | B7 analytics.daily + radar; B8 ffmpeg; B9 coperte | Job-urile reale înlocuiesc stub-urile `video.edit` / `cover.generate` |
| **~16** | **Sincronizare 3:** feature freeze | | |
| 16-20 | A10 PWA, mascota, lustruire | B10 Deploy, calitatea agenților, date demo | |

**De ce nu așteaptă nimeni:**

- **Track A nu așteaptă:** fiecare ecran se construiește pe un scenariu `/dev` și pe un stub care răspunde deja corect.
- **Track B nu așteaptă:** fiecare job se testează pe scenarii, fără UI. Ce înlocuiește în spatele unui stub, UI-ul vede automat.

## Regulile de colaborare

1. **Fiecare își atinge doar folderele lui** (tabelul de ownership din `CLAUDE.md`). Excepție: contractele, cu regula 2.
2. **Schimbările de contract.** Adaugi doar câmpuri opționale. Pui și valoarea în fixture și în stub, și anunți pe chat: „contract: `PlannedPost.hook?: string`”. Ce strică ceva existent se discută întâi.
3. **Dacă îți lipsește ceva de la celălalt**, nu aștepta: adaugă singur câmpul opțional plus valoarea în fixture și anunță. Celălalt îl face real când ajunge acolo.
4. **Statusurile sunt sacre.** Nu inventa statusuri noi fără să le pui în contract și în diagrama de mai sus.
5. **Commit-uri mici, pull des:** `git pull --rebase` cel puțin la oră. `pnpm typecheck` trebuie să treacă înainte de push.
6. **Un singur fișier comun cu risc de conflict:** schema DB (`packages/core/src/db/schema.ts`). O editează doar Track B. Track A cere în chat.
7. **Testați pe scenarii, nu pe date făcute de mână:** dacă un scenariu lipsește, se adaugă în `/dev`.

## Semnalele că ceva nu merge

- Unul dintre voi scrie „aștept să termini X”. **Stop:** adăugați stub-ul sau fixture-ul care lipsește, în 5 minute, și continuați.
- Același fișier apare modificat de amândoi în `git pull`. Reverificați ownership-ul.
- Un ecran merge doar pe datele unui singur artist. Verificați-l pe toate scenariile.

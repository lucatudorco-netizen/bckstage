# Track A — Interfață și produs

Reguli pentru toate task-urile:

- Layout de telefon (lățime de 375-430px), shadcn/ui + Tailwind, interfața în engleză.
- Datele vin prin `lib/api-client.ts`, tipizat din `packages/core/src/contracts`. Toate endpoint-urile există de la P0, ca stub-uri cu date din seed, deci lucrezi direct pe API. `USE_FIXTURES` e doar plasa de siguranță dacă API-ul pică.
- Construiește fiecare ecran pornind de la scenariul potrivit din `/dev` (`06-lucru-in-paralel.md`) și verifică-l pe toate scenariile relevante.
- Dacă îți lipsește un câmp: adaugă-l opțional în contract, cu valoare în fixture și stub, și anunță-l pe Dennis. Nu aștepta.
- Fiecare cifră afișată are `<SourceBadge source capturedAt />`. Pentru `demo` apare „Simulated”.
- Stări obligatorii pe fiecare ecran: loading (skeleton), gol, eroare.
- O singură acțiune principală pe ecran, cu buton mare jos, ușor de atins cu degetul mare.

---

## A1 — Landing, demo picker, auth UI
- `/`: ce e Backstage (o frază), **Get started** și **Try demo**.
- Try demo deschide 4 carduri (Trap artist / Pop artist / Folk artist / Record label) → `POST /api/demo/:persona` → `/home` sau `/label`.
- `/login`, `/signup` (email + parolă sau magic link), `/invite/[token]` (artistul acceptă invitația casei).
- **Gata când:** din landing intri în 2 click-uri în contul demo trap, pe home.

## A2 — Onboarding
- `/onboarding/connect`: lista de platforme (TikTok, Instagram, YouTube, Spotify).
  - Butonul **Connect** face redirect pe URL-ul de conectare (Zernio) și apoi întoarcerea.
  - Alternativa „Just enter my handle”.
  - Spotify: link de artist.
- `/onboarding/analyzing`: pași animați cu progres real din `GET /api/jobs/:id`, de exemplu „Reading 34 TikTok posts…”.
- `/onboarding/questions`: 4-5 întrebări, câte una pe ecran, cu chip-uri rapide plus text. Pot apărea în timp ce rulează analiza.
- `/onboarding/profile`: fișa personajului ca o „carte de vizită”:
  - who;
  - pilonii de conținut, cu procente;
  - never does;
  - vocea, cu exemple;
  - top postări + de ce;
  - cele mai bune ore;
  - artiști similari;
  - „You say vs. you post”.
  
  Plus cardul **Missing data**, cu acțiuni. Toate secțiunile sunt editabile.
- **Gata când:** fluxul complet merge pe fixture-uri, iar profilul arată toate câmpurile din `PersonaSheet`.

## A3 — Home (Mainpage)
- 3 carduri de cifre (valoare, delta pe 7 zile, mini sparkline în Recharts, sursa).
- Cardul obiectivului, cu progres și termen.
- Banda săptămânii, cu zilele de postare evidențiate.
- Cardul **Today**: postarea de azi, cu butonul „Upload video” → `/post/[id]`. Dacă nu e nimic azi, apare următoarea.
- Recomandarea zilei: un card scurt, cu „why”.
- **Gata când:** home arată corect toți cei 3 artiști demo.

## A4 — Calendar
- Grila lunară (pe telefon) și lista pe zile dedesubt.
- Tipurile de evenimente, cu culori distincte: postare planificată (după status), termen de lansare, moment de nerefuzat, zi ratată.
- Tap pe o zi → bottom sheet cu evenimentele. Tap pe o postare → detalii sau `/post/[id]`.
- Pentru zilele ratate: „Move to tomorrow”.
- **Gata când:** pentru artistul trap se văd termenele de la R−28 la R+7 și postările.

## A5 — Timeline: wizard, generating, review
- `/timeline/new`: 4 pași (tip → obiectiv → perioadă (+ data lansării la Release) → câte postări), cu sumar și **Generate**.
- `/timeline/[id]/generating`:
  - ecranul de loading cu pașii agenților („Understanding your goal” → „Finding what works for artists like you” → „Writing your posts” → „Your manager is checking every idea”);
  - **pop-up-uri cu întrebări** când statusul e `needs_input` → `POST /api/timelines/:id/answers`;
  - opțional, contorul „X ideas rejected for not fitting you”.
- `/timeline/[id]/review`: un card pe postare (data, platformele, formatul, titlul, scriptul, descrierea, „Why this fits you” cu data refs).
  - **Accept** / **Reject**. Reject cere un motiv: chip-uri + text.
  - Butonul „Accept all remaining”.
  - Secțiunea restrânsă „Rejected by your manager” (ce a respins criticul și de ce): face vizibil că aplicația nu dă idei de influencer.
- **Gata când:** ai cap-coadă fixture → review → calendar.

## A6 — Post today
- `/post/[id]`:
  1. briefing-ul postării (ce filmezi, scriptul);
  2. **upload** pentru unul sau mai multe videoclipuri, cu progres;
  3. „Edit in Tools” (opțional) → `/tools/editor/[mediaId]?return=/post/[id]`;
  4. descrierea și hashtag-urile generate, editabile, cu badge-ul „checked by your manager”;
  5. alegerea platformelor;
  6. **Approve & Publish**: un buton care pornește publicarea, cu status per platformă și link.
- **Gata când:** fluxul merge cu publicarea demo (simulată), iar postarea apare ca `posted`.

## A7 — Analytics + Profile
- `/analytics`, cu secțiuni:
  - creșterea pe platforme (7/30 de zile);
  - progresul spre obiectiv;
  - „What worked” (top postări + de ce);
  - consistența (planificat vs postat);
  - „Breaking out in your scene”;
  - „Trends that fit you” (fiecare cu „fits because…”);
  - recomandările zilei;
  - „Updated today 06:00” + sursele.
- `/profile`:
  - fișa personajului (aceeași componentă ca la A2);
  - conturile conectate + status;
  - datele lipsă;
  - preferințele învățate („You don't do: dance challenges — learned from 2 rejections”);
  - setările de notificări + **Enable notifications** (push);
  - logout.

## A8 — Label admin
- `/label`:
  - header-ul cu locurile (ex. 8/100 used);
  - **Breakout Radar** (top 3 artiști cu creșterea care accelerează, grafic Recharts);
  - roster-ul: listă cu cifrele principale, consistența (postat/planificat) și tendința.
- `/label/artists/[id]`: vederea read-only a artistului (cifre, calendar, obiective, istoricul postărilor).
- `/label/seats`: invitații (link copiabil / email) și lista de invitații.
- **Gata când:** contul demo `label` arată roster-ul cu 8 artiști și radarul.

## A9 — Tools UI
- `/tools`: 3 carduri (Auto shorts, Editor, Album cover) + librăria media.
- `/tools/shorts`: upload videoclip muzical → job → grilă cu 3-5 shorts (preview, Save to calendar / Download).
- `/tools/editor/[mediaId]`:
  - player;
  - trim cu două mânere;
  - crop 9:16 (cadru tras stânga-dreapta);
  - text overlay (text, poziție, stil din 3 presetări);
  - **Export** → job → la final se întoarce la `return` dacă există.
- `/tools/cover`: alegi lansarea + mood-ul (chip-uri) → 4 variante → Use as cover.

## A10 — PWA, mascota, lustruire (P4)
- Manifest + service worker; instalabil pe iOS și Android; ecranul „Add to Home Screen” cu instrucțiuni.
- Mascota: componentă placeholder (avatar + bulă de text) pentru empty states, notificări în aplicație și recomandarea zilei.
- Tranziții între ecrane, haptics unde se poate, skeleton-uri, verificarea pe ecrane de 375px.

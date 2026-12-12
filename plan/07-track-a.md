# 07 — Track A: design, UX, deploy, mascotă, legătura cu backend-ul

## 1. Direcția de design (v2, decisă pe 2026-12-12)

> Versiunea 1 (stencil, chihlimbar, albastru, „road case”) a fost **respinsă**: prea încărcată. Promptul utilizatorului are prioritate față de orice altceva din plan.

### Ce a cerut utilizatorul

- **Clean, alb-negru. Cu viață, dar profesionist. Nu copilăresc.**
- Referința principală: **Opal** (aplicația iOS de screen time, finalistă la Apple Design Awards). Brand kit: https://brandkit.opal.so/
- **Fără cristale sau gem-uri.** Singurul element bogat vizual e **boxa**, generată în Higgsfield.
- Instalăm pe **iPhone**, deci aplicația trebuie să arate și să se comporte ca una nativă iOS.
- Fără ilustrații desenate de mână în cod (fără SVG-uri de personaje).

### Ce luăm de la Opal

| Element | Opal | Backstage |
|---|---|---|
| Fundal | `#000000` pur | `#000000` |
| Text principal | `#FFFFFF` | `#FFFFFF` |
| Text secundar | `#BCBBC0` | `#BCBBC0` |
| Suprafețe | `#3A3A3A` | trei niveluri: `#111111` (card) · `#1C1C1E` (card ridicat, sheet) · `#3A3A3A` (bordură, separator, control inactiv) |
| Gradient | doar la momentele de milestone, niciodată ca fundal | **Nu folosim.** Momentul „wow” e boxa |
| Gradient pe text | `#BCBBC0 → #FFFFFF` pe titluri | Opțional, doar pe cifra cea mai importantă de pe un ecran |
| Font | SF Pro, 5 greutăți (Light → Bold) | **SF Pro** (sistemul iPhone, `-apple-system`) |
| Titluri | Bold 700, tracking −0.04em | la fel |
| Subtitluri | Semibold 600, −0.02em | la fel |
| Body | Medium 500 / Regular 400, în `#BCBBC0` | la fel |
| Cifre mari | Light 300, alb 70% | Light sau Bold, după context, cu `tabular-nums` |
| Layout | carduri închise în grilă de 2, chip-uri mici tip pill, cifre mari în centru | la fel, adaptat conținutului nostru |

**Culoare pentru status** (singura excepție de la alb-negru, în doze mici: un punct, un text mic): verde iOS `#30D158` = publicat sau aprobat, roșu iOS `#FF453A` = ratat sau eroare. Nimic altceva colorat.

### Scara tipografică (după Apple HIG, în pt)

Large Title 34 · Title 1 28 · Title 2 22 · Title 3 20 · Headline 17 semibold · Body 17 · Callout 16 · Subheadline 15 · Footnote 13 · Caption 12.

### Forme și spațiere

- Grilă de 4pt. Marginile laterale sunt de 20pt.
- Colțuri: card 20 · element în card 12 · buton 14 sau complet rotund (pill) · chip complet rotund.
- Fără umbre. Ierarhia vine din nivelurile de gri.
- Butonul principal e alb cu text negru, pe toată lățimea, jos. Butonul secundar e `#1C1C1E` cu text alb.

### Denumirile

Rămân **de lucrat**. „Day sheet”, „Your rider” și restul sunt doar propuneri. Toate textele stau în `apps/web/lib/copy.ts`.

### Procesul

1. **Planșă de stil** în Claude Design: tokenii, tipografia în acțiune, componentele. Utilizatorul o aprobă.
2. Ecranele, pe rând, în ordinea: Home → Postarea de azi → Aprobarea planului → Calendar → Profil, apoi onboarding-ul. Layout-ul Home îl decidem noi, după spațiu și blocuri.
3. Fiecare ecran trece prin `mobile-app-design:ios-review` și `unslop` înainte să fie arătat.

## 2. Skill-urile de design pe care le folosim

| Când | Skill |
|---|---|
| Ecrane iOS native (navigație, liste, sheet-uri, safe areas, Dynamic Type) | `mobile-app-design:ios-screens`, `mobile-app-design:ios-flows` |
| Verificarea fiecărui ecran înainte să-l arătăm | `mobile-app-design:ios-review`, `ui-design-review:ui-review` |
| Scos aerul de AI din ecrane | `unslop` (heydamir, în `.claude/skills/unslop`) |
| Scos aerul de AI din texte | `hzblj-skills:unslop` |
| Corectarea problemelor găsite | `ui-design-review:ui-polish` |
| Comparații cu aplicații reale | `ui-design-review:ui-compare` |
| Tokenii + catalogul de componente | `mobile-design-system:mobile-design-system` |
| Microcopy, empty states, erori | `design:ux-copy` |
| Accesibilitate (la feature freeze) | `design:accessibility-review` |
| Grafice | `dataviz` |
| Finisaj de cod (Tailwind, tipografie, interacțiuni) | `hzblj-skills:tailwind`, `ui-typography`, `ui-interactions`, `ui-motion` |
| Mascota | Higgsfield (conector) |

Opțional: serverul UXKIN (ecrane din peste 300 de aplicații iOS reale) cere autorizare din `/mcp`.

## 3. Best practices UI/UX (checklist pentru fiecare ecran)

**Telefonul:**

- Ținte de atingere de minimum 44×44px. Acțiunea principală stă jos (`pb-[env(safe-area-inset-bottom)]`).
- Folosim `100dvh`, nu `100vh` (bara de adrese de pe iOS).
- Câmpurile de input au minimum 16px, altfel iOS face zoom. `inputmode`/`type` corect, `autocomplete`.
- Nimic nu depinde de hover. Bottom sheet-urile înlocuiesc modalele. Swipe-ul pe carduri (Review) are mereu și butoane.

**Feedback și stări:**

- Skeleton-uri, nu spinnere. Job-urile lungi arată pașii reali (`JobProgress`).
- UI optimist pentru Accept / Reject / Approve, cu undo în toast timp de 5 secunde.
- Fiecare ecran are trei stări: loading, gol (o invitație la acțiune, cu mascota) și eroare (spune ce s-a întâmplat și ce faci; nu își cere scuze).
- Haptics (`navigator.vibrate`, doar pe Android) la aprobare și publicare.

**Conținut:**

- Copy în engleză, sentence case, verbe active. Butonul spune exact ce face: „Publish to 3 platforms”, nu „Submit”. Același cuvânt circulă prin tot flow-ul: Publish → Publishing… → Published.
- Datele sunt relative și clare: „in 3 days”, „tomorrow 20:00”.
- Fiecare cifră are `SourceBadge`. Datele de demo apar ca „Simulated”. Dacă o dată lipsește, ecranul spune asta și oferă o acțiune.
- Recomandările arată mereu **„Why this fits you”**, cu cifra artistului.

**Accesibilitate și performanță:**

- Contrast AA (verificat pe `chalk-dim` / `case`). Focus vizibil. `prefers-reduced-motion` respectat. Etichete pe iconițe.
- Imaginile și videoclipurile sunt lazy. Fonturile prin `next/font`. LCP sub 2,5s pe 4G. Componentele grele (Recharts, editorul) se încarcă dinamic.

## 4. Deploy-ul și versiunea de telefon

**Unde publicăm:**

- **Domeniul: `bck.atlas-scales.ro`**, pe **serverul Hetzner Atlas Scales** care există deja (decis pe 2026-12-12).
- DNS: o înregistrare `A` pentru `bck` → IP-ul serverului.
- Pe server rulăm cu Docker Compose: `postgres`, `api`, `worker`, `web`.
- **Atenție, serverul e comun.** Dacă pe el rulează deja un reverse proxy pe porturile 80/443 (nginx, Caddy, Traefik), **nu** pornim încă un Caddy. Adăugăm în proxy-ul existent un site pentru `bck.atlas-scales.ro`:
  - `/api/*` → `127.0.0.1:4100` (api);
  - restul → `127.0.0.1:3100` (web);
  - porturile containerelor sunt legate doar pe localhost.

  Caddy-ul din `infra/` rămâne doar pentru un server gol. Postgres-ul nostru e separat (alt container, alt volum) și nu atinge bazele de date existente.
- HTTPS e obligatoriu pentru PWA și notificări; certificatul îl face proxy-ul existent.
- **Deploy automat:** la fiecare push pe `main`, un GitHub Action se conectează prin SSH la server și rulează `infra/deploy.sh`. Îl face Dennis (B10). Până atunci, rulăm manual.

**Versiunea de telefon = PWA:**

- Aplicația se instalează din browser, fără App Store.
- `manifest.webmanifest`: `display: standalone`, `theme_color: #1E1D21`, iconițe 192/512 + maskable, `apple-touch-icon`.
- Service worker-ul face trei lucruri: păstrează shell-ul aplicației în cache (pornește instant), primește notificările push și deschide ecranul potrivit la tap pe notificare.
- **Instalarea:**
  - Android: butonul „Install app” (evenimentul `beforeinstallprompt`).
  - **iOS (ținta principală: instalăm pe iPhone):** nu are buton de instalare, așa că avem un ecran cu 2 pași ilustrați (Share → Add to Home Screen). Pe iOS, **push-ul merge doar după instalare** (iOS 16.4+). Testăm de la început în Safari pe iPhone: safe areas, status bar (`apple-mobile-web-app-status-bar-style: black-translucent`) și splash.
- Dacă vreodată vrem App Store: împachetăm cu Capacitor. Nu azi.

**Testarea pe telefon în timpul dezvoltării:**

- Rapid: `pnpm dev`, apoi deschizi `http://<IP-ul Mac-ului>:3000` pe telefon, în același Wi-Fi. Fără push sau instalare, pentru că lipsește HTTPS.
- Complet (PWA + push): `brew install cloudflared && cloudflared tunnel --url http://localhost:3000` dă un URL HTTPS temporar pentru telefon. Sau direct pe serverul Hetzner, după primul deploy.

## 5. Mascota și notificările

### Mascota: **boxa** (decisă pe 2026-12-12, fără nume)

- **Varianta aleasă: B (linie albă subțire)**, fișierul `design/mascot/drafts/B-line-1.png`. Pentru iconița aplicației, la dimensiuni mici, vom îngroșa liniile.
- **Cum arată:** un monitor de studio cu două căi (tweeter sus, woofer jos), văzut din trei sferturi. Referința e la utilizator: boxa neagră cu inele deschise la difuzoare. **Minimalist, alb-negru, fără față, fără culoare, fără look de animație.** Ilustrație plată și curată, nu 3D încărcat.
- **Rolul:** dă viață aplicației în **logo / iconița aplicației** și în **notificări** (pe iOS, notificarea web push arată iconița aplicației). Pe lângă asta apare în empty states.
- **Doar 3 ipostaze** (nu pierdem timp pe ce nu folosim):

| Ipostază | Unde |
|---|---|
| **idle**: boxa simplă | logo, iconița aplicației, splash, empty states |
| **playing**: aceeași boxă, cu 2-3 unde de sunet fine | publicat, prag atins, plan gata |
| **off**: aceeași boxă, estompată | zi ratată, ore de liniște |

- **Cum o facem:** în Higgsfield, prin conectorul din Claude (folosește creditele planului de pe higgsfield.ai, nu API-ul). Export PNG transparent la 1024 px. Din ipostaza idle derivăm iconița aplicației: boxa albă pe pătrat negru, 1024 și 512/192 pentru PWA, plus `apple-touch-icon` 180.

**Vocea mascotei** e un tour manager calm. Propoziții scurte, concrete, fără semne de exclamare în serie, maximum un emoji, fără vinovăție. Spune mereu următorul pas și de ce.

> Snippet day. 15 seconds in the studio, one take. Your studio clips do 2× your average.
>
> 12 days quiet. One studio clip tonight keeps the momentum going.
>
> Spotify pitch closes tomorrow. It takes 5 minutes.
>
> "Neon" just passed 50K streams. Thank the fans while it's hot.
>
> Your plan for "Neon" is ready: 9 posts. I cut 3 that weren't you.

### Notificările

| Tip | Când | Unde duce |
|---|---|---|
| Post day | La cea mai bună oră a artistului minus 3h | `/post/[id]` |
| Deadline tomorrow | Cu o zi înainte, la 10:00 | Calendar, ziua respectivă |
| Missed post | A doua zi, la 10:00 | `/post/[id]`, cu „Move to tomorrow” |
| Quiet streak | După N zile fără postare (N vine din ritmul lui) | Home |
| Milestone | Când e atins un prag | Analytics + o idee de postare |
| Plan ready | La finalul `timeline.generate` | Review |
| Needs your input | Pipeline-ul s-a oprit cu o întrebare | Generating |
| Published / failed | La finalul publicării | `/post/[id]` |
| Daily brief | Opțional, la 09:30 | Analytics |

**Reguli:**

- Maximum 2 push-uri pe zi; restul ajung doar în inbox.
- Ore de liniște 22:00–09:00 (configurabile).
- Fiecare tip se poate opri din Profile.
- Fiecare push duce direct la ecranul de acțiune.

**Cine face ce:**

- **Dennis (server):** decide *când* și *ce* (cron-ul `reminders.tick`, tabelul `notifications`, trimiterea Web Push). Detalii în brief-ul de API.
- **Noi (Track A):**
  - permisiunea, cerută la momentul potrivit: după primul timeline acceptat („Want a nudge on post days?”), nu la prima deschidere;
  - pe iOS, întâi ecranul de instalare;
  - afișarea în service worker și deschiderea ecranului corect la tap;
  - inbox-ul din Home;
  - setările din Profile.

## 6. Legătura cu backend-ul

**Regula:** frontend-ul **doar apelează endpoint-uri**. Toată munca grea rulează pe server, făcută de Dennis:

- agenții AI, scraping-ul, statisticile, analytics-ul de dimineață;
- reminderele, publicarea, ffmpeg-ul.

**Schimbarea față de planul inițial:** backend-ul devine o aplicație separată, `apps/api` (Hono), deținută integral de Dennis. `apps/web` e 100% al nostru și nu conține cod de server.

- Același domeniu: în dev, Next face proxy pe `/api/*` spre API; în producție, Caddy. Cookie-urile de login merg, fără CORS.
- Contractul e în `packages/core/src/contracts`. Lista completă de endpoint-uri pentru Dennis e în `plan/08-api-brief-dennis.md`.

**Cum consumăm API-ul (pattern-ul unic din aplicație):**

- `lib/api-client.ts` (fetch tipizat din contracte) plus **TanStack Query**. Fiecare resursă are un hook: `useHome()`, `useCalendar(range)`, `useTimeline(id)`, `useAnalytics()`, `useRoster()`.
- **Citirile** (Home, Calendar, Analytics, Label) sunt deja calculate pe server, deci răspunsul vine instant. Le reîmprospătăm la focus și după mutații.
- **Acțiunile lungi** (persona, content planner, descriere, editare video, publicare, coperte):
  1. `POST` întoarce `{ jobId }`;
  2. `useJob(jobId)` face polling la `GET /api/jobs/:id` la fiecare 1,5s;
  3. ecranul arată pașii;
  4. la `needs_input` apare pop-up-ul; la `done` invalidăm datele și mergem mai departe.
- **Erorile:** `{ error: { code, message } }` → mesaj clar în UI. La 401 → `/login`.
- **Dezvoltarea:** endpoint-urile există de la P0 ca stub-uri, iar scenariile `/dev` ne pun direct în orice stare. Nu așteptăm nimic de la Dennis.

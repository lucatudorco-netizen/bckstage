# 07 — Track A: design, UX, deploy, mascotă, legătura cu backend-ul

## 1. Direcția de design

### Subiectul, publicul, scopul

- **Subiectul:** culisele unui concert. Lumea din spatele scenei: case de transport (road cases) cu text pictat cu șablonul, lumini de scenă cu filtre colorate (gels), *day sheet*-ul pe care tour managerul îl dă echipei în fiecare dimineață și *rider*-ul artistului.
- **Publicul:** artiști la început sau la mijloc de drum (trap, pop, folk), de pe telefon, adesea seara sau noaptea.
- **Scopul aplicației:** să-i spună artistului, în 3 secunde, *ce are de făcut azi și de ce*.

### Tonul general (cerut explicit)

**Cu viață, dar profesionist. Nu copilăresc.** Aplicația trebuie să pară o unealtă serioasă de industrie, folosită de un manager bun, nu o jucărie. Viața vine din:

- tipografie (stencil-ul);
- lumina caldă de pe Today;
- micro-interacțiuni care răspund la acțiuni;
- vocea mascotei.

Nu vine din culori țipătoare, ilustrații infantile sau animații decorative.

### Conceptul: „Backstage, nu dashboard”

Folosim vocabularul de culise acolo unde artistul îl înțelege imediat. Ajută la orientare, nu e decor:

| În aplicație | Termenul de culise | De ce merge |
|---|---|---|
| Ecranul Today | **Day sheet** | Tour managerul dă dimineața lista cu ce se întâmplă azi. Exact asta e ecranul |
| Fișa personajului | **Your rider** | Rider-ul spune ce cere artistul și ce *nu acceptă*. Exact „never does” |
| Casa de discuri | **All-access** | Ecusonul AAA: casa vede tot, dar doar citește |

Restul ecranelor au nume simple: Calendar, Analytics, Tools, Profile. Tab bar-ul folosește numele simple.

> **Denumirile nu sunt finale** (Day sheet, Your rider, All-access și restul). Le mai lucrăm. În cod, toate textele vizibile stau într-un singur fișier de copy (`apps/web/lib/copy.ts`), ca să le schimbăm ușor.

### Tokenii

**Culori** (o singură temă, întunecată):

| Nume | Hex | Rol |
|---|---|---|
| `case` | `#1E1D21` | Fundalul: laminatul unei case de transport, gri-negru cald (nu `#0B0B0B`) |
| `case-raised` | `#2A282E` | Suprafețe ridicate, carduri, sheet-uri |
| `trim` | `#3D3A42` | Margini, separatoare (ca ramele de aluminiu ale casei) |
| `chalk` | `#EEEAE3` | Textul principal: vopseaua albă de pe case |
| `chalk-dim` | `#A39FA8` | Textul secundar, sursele, metadatele |
| `gel-amber` | `#FFB25E` | **Acțiunea de acum:** Today, butonul principal, linia artistului în grafice |
| `gel-blue` | `#6C5CF5` | **Planificat:** postările programate, comparațiile din grafice, linkurile |
| `gel-red` | `#F0524F` | Ratat, eroare, termen depășit |
| `gel-green` | `#4CC38A` | Publicat, aprobat, obiectiv atins |

De ce două culori-gel: o singură culoare stridentă pe negru e clișeul de evitat. La noi, culorile au roluri: chihlimbar = *acum*, albastru = *mai târziu*. Ca la luminile de scenă, culoarea spune ce se întâmplă.

**Tipografie:**

- **Display: Big Shoulders Stencil** (Google Fonts, variabil). Litera de șablon de pe casele de transport. Folosit **doar** pentru titlurile ecranelor, cifrele mari din statistici și numerele zilelor din calendar, la minimum 24px. **Aici ne cheltuim tot curajul vizual.**
- **Text: Instrument Sans** (Google Fonts, variabil). Tot restul interfeței. Cifrele cu `tabular-nums`.
- **Scara** (mobil): 13 · 15 · 17 (body) · 20 · 28 · 40 · 56. Line-height 1,45 pentru text și 1,05 pentru display. Textul rămâne sub ~65 de caractere pe rând.
- Fără etichete ALL CAPS, fără font monospace pentru etichete mici, fără „→” după butoane. Sentence case peste tot.

**Forme:**

- Raza colțurilor urmează ierarhia, concentric: ecran sau sheet 24 · card 16 · element din card 10 · chip-uri complet rotunde.
- Fără umbre gri generice. Ridicarea se face prin `case-raised` plus o margine de 1px `trim`.
- Doar Today primește o lumină caldă discretă, ca un reflector (radial `gel-amber` la 8% opacitate).

### Layout-ul

O coloană aliniată la stânga, cu padding lateral de 20px și safe areas respectate. Fiecare ecran are titlul în stencil sus, conținutul, iar **acțiunea principală e fixată jos**, în zona degetului mare, deasupra tab bar-ului.

```
Home                               Day sheet (Today)
┌──────────────────────────┐       ┌──────────────────────────┐
│ Tuesday 14               │ ← stencil  │ Snippet day       │
│ [boxa] Snippet day. 15s  │       │ 15s · studio · one take  │
│ in the studio tonight.   │       │ Why: your studio clips   │
│                          │       │ do 2.1× your average  ⓘ  │
│ ┌ Today ────────────────┐│ ← amber glow │ Script ▸          │
│ │ Studio snippet · 20:00││       │ ┌──────────────────────┐ │
│ │ TikTok, IG            ││       │ │   + Upload video     │ │
│ └───────────────────────┘│       │ └──────────────────────┘ │
│ 12.4K   38.1K    +18%    │ ← stats in stencil              │
│ TikTok  Monthly  Streams │       │                          │
│ demo    demo     demo    │ ← source  │                    │
│ Goal: Neon → 100K ▓▓▓░░  │       │                          │
│ M T W T F S S  (week)    │       │ [ Edit in Tools ]        │
│                          │       │ [ Upload video ]  ← main │
├──────────────────────────┤       ├──────────────────────────┤
│ Home Cal  ＋  Stats  Me  │       │ Home Cal  ＋  Stats  Me  │
└──────────────────────────┘       └──────────────────────────┘
```

Statisticile de pe Home **nu** stau în 3 carduri identice. Formează un singur rând, ca o bandă de VU-metre: trei cifre mari în stencil, fiecare cu eticheta și sursa sub ea. Board-ul cere 3 statistici; forma e alegerea noastră.

### Principiile vizuale (pentru orice ecran nou)

1. Curajul stă într-un singur loc: tipul stencil. Restul interfeței e liniștit.
2. Culoarea are un sens: chihlimbar = acum, albastru = planificat, roșu = ratat, verde = gata.
3. O singură acțiune principală pe ecran, jos.
4. Fiecare cifră are sursa sub ea, în `chalk-dim`, mic.
5. Mișcare doar ca răspuns la acțiunea artistului, plus un singur moment orchestrat: reveal-ul rider-ului la finalul onboarding-ului.

## 2. Skill-urile de design pe care le folosim

Sunt instalate pe Mac-ul tău, iar subagentul `frontend-builder` le încarcă la nevoie.

| Când | Skill |
|---|---|
| Direcție vizuală, critica unui ecran | `frontend-design:frontend-design`, `design:design-critique` |
| Tailwind cu tokeni semantici | `hzblj-skills:tailwind` |
| Tipografie, suprafețe, mișcare, interacțiuni | `hzblj-skills:ui-typography`, `ui-surfaces`, `ui-motion`, `ui-interactions` |
| Lustruirea finală a unei componente | `hzblj-skills:polish` |
| Structura componentelor și a hook-urilor | `hzblj-skills:component-architecture`, `compound-components`, `hooks`, `type-safety`, `performance` |
| Rutele Next.js | `hzblj-skills:nextjs-routing` |
| Grafice (Recharts): culori, legende, axe | `dataviz` |
| Microcopy, empty states, erori | `design:ux-copy` |
| Accesibilitate (la feature freeze) | `design:accessibility-review` |
| Mascota, logo-ul, iconița aplicației (SVG) | `logo-design` |
| Animațiile mascotei, micro-interacțiuni în CSS | `hzblj-skills:css-animations` |
| Ilustrații ale mascotei, imagini de prezentare | Higgsfield (conector) |

**Nu folosim:** skill-urile de React Native (`native-feel`, `reanimated-*`, `skia`), GSAP (prea greu pentru ce ne trebuie) și `hzblj-skills:project` (Turborepo; noi nu-l folosim).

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

### Mascota: **boxa** (decis pe 2026-12-12; numele e încă de ales)

- **Cine e:** o boxă de scenă (monitor sau boxă de concert) cu personalitate. Membrana difuzorului îi e „fața”, iar bula de text iese de lângă ea.
- **Cum o facem:** în **Higgsfield**, ca personaj consecvent, mai întâi un character sheet, apoi câte o imagine pe ipostază. Export PNG/WebP cu fundal transparent, la 3 mărimi: 48 (notificări, iconițe), 160 (Home) și 320 (empty states, onboarding).
- În aplicație, peste imagine adăugăm doar mișcare discretă din CSS: un mic „thump” de bas la hype, un puls la nudge.
- **Ipostazele:**

| Ipostază | Când apare |
|---|---|
| idle | stă relaxată, pe Home când nu e nimic urgent |
| nudge | se apleacă spre tine, cu un mic puls, la reminder sau postarea de azi |
| hype | membrana bubuie, bas vizibil, „confetti” în culorile gel, la un prag atins sau la publicare |
| worried | volumul la minimum, privire îngrijorată, la o zi ratată sau o eroare |
| thinking | cu căștile pe urechi, „ascultă”, în loading-ul agenților |
| sleeping | scoasă din priză, cablul atârnă, în orele de liniște sau empty states noaptea |
| welcome | face cu mâna sau din cablu, la onboarding și pe ecranul de instalare |

- **Unde apare:** pe Home (o singură replică, cea mai importantă acum), în empty states, în iconița notificărilor, în loading-ul agenților („Checking every idea against your rider”) și pe ecranul de instalare.
- **Stilul imaginilor:** cu viață, dar profesionist, **nu copilăresc**. Trebuie să se potrivească cu tema. Corpul e laminat închis, cu detalii chihlimbar și albastru-gel. Fără look 3D „de jucărie” generic.
- **Fără nume.** Mascota rămâne „boxa”, fără nume propriu (decis pe 2026-12-12). În UI nu o prezentăm cu nume: doar apare și vorbește.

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

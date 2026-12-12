# 01 — Flow-ul complet și ecranele

Interfața e în engleză, deci rutele și textele din UI sunt în engleză. Layout-ul e de telefon, iar pe desktop rămâne centrat.

## Harta aplicației

```mermaid
flowchart TD
  L[Landing] -->|Sign up / Log in| OB1
  L -->|Try demo| DP[Demo picker: Trap / Pop / Folk / Label]
  DP --> HOME
  DP --> LBL

  subgraph Onboarding
    OB1[Connect accounts\nTikTok, IG, YouTube, Spotify] --> OB2[Analyzing...\nAgent 1 builds the persona]
    OB2 --> OB3[4-5 questions\ngoal, years making music, ...]
    OB3 --> OB4[Agent 2 merges answers + analysis]
    OB4 --> OB5[Your profile\npersona sheet + data gaps]
  end
  OB5 --> HOME

  HOME[Home / Mainpage\n3 stats, goal, calendar, Today] --> CAL[Calendar]
  HOME --> NEW[+ New timeline]
  HOME --> TODAY[Post today]
  HOME --> AN[Analytics]
  HOME --> PROF[Profile]

  subgraph Timeline
    NEW --> Q[Questions: type, goal, period, how many posts]
    Q --> GEN[Generating\nAgent 2, then 1, then 3, then the critic\n+ extra-question pop-ups]
    GEN --> REV[Review: accept / reject with a reason]
    REV --> CAL
  end

  subgraph Daily
    PUSH[Mascot push:\n'Today is studio-snippet day'] --> TODAY
    TODAY --> UP[Upload video(s)]
    UP -->|wants edits| TOOLS
    UP --> CAP[Caption + hashtags generated\nchecked by the critic]
    TOOLS -->|finished video| CAP
    CAP --> APR[Approve]
    APR --> PUB[1 click: publish to the selected platforms]
  end

  subgraph Tools
    TOOLS[Tools] --> T1[Auto shorts from a music video]
    TOOLS --> T2[Editor: trim, crop 9:16, text]
    TOOLS --> T3[Album cover generator]
  end

  LBL[Label admin] --> R[Roster + Breakout Radar]
  LBL --> S[Seats & invites]
  R --> AD[Artist detail: stats, calendar, consistency, goals]
```

## Flow 1 — Onboarding (board: „Onboarding”)

1. **Sign up** (email + parolă sau magic link) sau **Try demo**.
2. **Connect accounts.** Artistul conectează TikTok, Instagram, YouTube și Spotify.
   - Cum se face conectarea depinde de research (`05-integrari.md`). Varianta probabilă: conectarea făcută de serviciul de postare, care servește și la publicare, plus handle-ul introdus manual pentru analiza publică.
   - Spotify: link-ul sau ID-ul profilului de artist, doar pentru identitate (D3).
3. **Analyzing** (Agent 1, analiza): citește postările, cifrele, copertele și capturile, apoi caută artiști similari. Produce fișa personajului (draft) și lista de date lipsă.
   - Ecranul arată progresul real: „Reading 34 TikTok posts…”, „Finding similar artists…”.
4. **4-5 întrebări** (pot apărea cât rulează analiza):
   - Ce obiectiv ai pentru următoarele 3 luni?
   - De câți ani faci muzică?
   - Ai o lansare programată? Dacă da, data și titlul.
   - Cum ai descrie muzica și imaginea ta în 3 cuvinte?
   - Ce nu ai face niciodată pe social media?
5. **Agent 2 (asistentul)** combină rezumatul analizei cu răspunsurile artistului și scoate profilul final. Profilul are două surse: ce spune artistul și ce a postat de fapt. Dacă se contrazic, apare explicit.
6. **Your profile:** fișa personajului, editabilă de artist, plus datele lipsă: „We don't have your TikTok views yet → connect or upload screenshots”.

## Flow 2 — Mainpage / Home (board: „Mainpage”)

- **3 carduri de cifre**, de exemplu followeri pe TikTok, ascultători lunari Spotify și vizualizări în ultimele 7 zile. Fiecare are tendința, sursa și data.
- **Obiectivul:** de exemplu „Track X → 100k streams”, cu bara de progres și termenul.
- **Calendarul de postări:** săptămâna curentă, cu zilele de postare evidențiate. Un tap deschide calendarul complet.
- **Cardul „Today”:** ce e de postat azi și butonul de upload. Dacă nu e nimic azi, apare următoarea postare.
- Tab bar jos: **Home · Calendar · ＋ · Analytics · Profile**. Butonul ＋ deschide: New timeline, Post now, Tools.

## Flow 3 — Creează un nou timeline (board: „Creeaza un nou timeline”)

1. **Întrebări:** tipul de timeline (Release campaign / Always-on / Tour-concert / Milestone push), obiectivul, perioada și câte postări.
   - La Release campaign se cere și data lansării, iar termenele se calculează înapoi de la ea.
2. **Generating** (loading screen). Pipeline-ul, exact ca pe board:
   1. **Agent 2 (asistentul)** sintetizează răspunsurile într-un brief.
   2. **Agent 1 (analiza)** primește brief-ul și caută idei și trenduri care merg: postările artiștilor similari, trenduri și sunete. Scoate tot ce nu se potrivește personajului.
   3. **Agent 3 (planner)** scrie ideile de conținut după regulile de copywriting, în vocea artistului. Fiecare postare are data, platformele, formatul, scriptul, descrierea și justificarea cu date.
   4. **Agent 2 (criticul)** aprobă sau respinge fiecare postare față de fișa personajului. Ce respinge se regenerează (maximum 2 runde).
   - **Pop-up-uri cu întrebări suplimentare:** dacă Agent 3 are nevoie de informații, pipeline-ul se oprește, artistul răspunde, apoi pipeline-ul continuă. Exemple: „Do you have studio footage for this track?”, „Is the music video shot yet?”.
3. **Accept postări:** carduri cu swipe sau butoane. Fiecare arată ideea, scriptul, de ce se potrivește și sursa datelor.
   - **Reject** cere un motiv: chip-uri rapide („not my style”, „no footage”, „wrong timing”) plus text liber. Motivul se salvează în preferințele artistului.
4. Ce e acceptat intră în calendar. Termenele lansării și momentele de nerefuzat se pun automat.

### Termenele lansării (deterministe, calculate înapoi de la data lansării R)

| Când | Ce |
|---|---|
| R−28 | Trimiterea la distribuitor |
| R−21 | Anunțul datei, linkul de pre-save și primul snippet |
| R−14 | Pitch-ul editorial pe Spotify for Artists (minimum 7 zile înainte) |
| R−10 | Canvas-ul și versurile urcate |
| R−7 | Al doilea snippet sau teaser |
| R−1 | Countdown |
| R0 | Postarea de lansare, Artist Pick și linkul din bio |
| R+3 / R+7 | Postări de menținere. Piesa nu se abandonează cât timp crește |

Termenele sunt configurabile per timeline.

### Momente de nerefuzat (generate din date, nu din trenduri)

- praguri atinse sau aproape atinse („Track X just passed 50k streams”);
- aniversări de lansare (1 an de la piesa Y);
- concerte în orașele cu mulți ascultători.

## Flow 4 — Daily (board: „Daily”)

1. **Mascota trimite push** (web push pe PWA):
   - „Today is snippet day — film 15s in the studio”;
   - „You haven't posted in 12 days”;
   - „Tomorrow: Spotify pitch deadline”.
2. **Pop-up-ul „Post today”:** artistul urcă videoclipul sau videoclipurile zilei.
3. Dacă vrea să-l editeze, apasă **Edit in Tools**. Editează acolo, iar videoclipul final se întoarce în slotul din calendar, gata de postat.
4. Descrierea și hashtag-urile se **generează automat** în vocea lui și trec prin critic. Artistul le poate edita.
5. **Approve**, apoi **Publish** (un click), pe platformele selectate prin serviciul de postare. Apare statusul pe fiecare platformă și linkul postării.
6. Aplicația ține minte zilele ratate, urmărește cifrele postărilor publicate și adaptează strategia.
   - Dacă e ratată o zi, se propune o mutare: „Move to tomorrow?”.

## Flow 5 — Analytics (board: „Analytics”)

Se actualizează în fiecare dimineață (cron la 06:00, Europe/Bucharest):

- creșterea artistului pe 7 și 30 de zile, pe fiecare platformă, și progresul spre obiectiv;
- **ce a mers:** topul postărilor și de ce, plus consistența (postat vs planificat);
- **artiști care explodează** pe TikTok, din aceeași scenă sau gen;
- **trenduri** filtrate prin personaj, cu marcajul „fits you because…”;
- **recomandarea zilei** de la asistent, de exemplu „Don't drop Track X — still growing +18% w/w”.

## Flow 6 — Casa de discuri (board: „Admin panel”)

1. Contul de admin al casei are **N locuri** (setate manual în demo).
2. **Invite artists:** link sau email. Artistul acceptă, iar contul lui se leagă de casă și ocupă un loc.
3. **Roster:** fiecare artist cu cifrele principale, cât a postat (planificat vs postat), obiectivul și tendința.
4. **Breakout Radar:** artiștii din roster a căror creștere accelerează.
5. **Detaliile artistului:** cifrele, calendarul, obiectivele și istoricul postărilor. Casa doar citește, nu editează.

## Flow 7 — Tools (board: „Tools”)

- **Auto shorts:** urci un videoclip muzical și primești 3-5 clipuri verticale de 15-30 de secunde, alese după cele mai energice momente. Le salvezi în calendar sau în librărie.
- **Editor:** trim, crop 9:16 (încadrare centrată sau mutată manual) și text overlay. Exportul se face pe server cu ffmpeg.
- **Album cover generator:** pleacă de la profil și lansare (titlu, mood) și generează 4 variante.
- *Doar dacă rămâne timp:* efecte AI.

## Ecrane și rute

| Rută | Ecran | Track |
|---|---|---|
| `/` | Landing + Try demo | A |
| `/login`, `/signup`, `/invite/[token]` | Auth | A (UI) / B (logică) |
| `/onboarding/connect` | Conectarea conturilor | A |
| `/onboarding/questions` | Întrebările | A |
| `/onboarding/analyzing` | Progresul analizei | A |
| `/onboarding/profile` | Profilul generat | A |
| `/home` | Mainpage | A |
| `/calendar` | Calendarul (lună + listă pe zile) | A |
| `/timeline/new` | Wizard-ul | A |
| `/timeline/[id]/generating` | Loading + pop-up-uri | A |
| `/timeline/[id]/review` | Accept / reject | A |
| `/post/[plannedPostId]` | Post today: upload → descriere → aprobare → publicare | A |
| `/tools`, `/tools/shorts`, `/tools/editor/[mediaId]`, `/tools/cover` | Tools | A |
| `/analytics` | Analytics | A |
| `/profile` | Profil, conturi, date lipsă, setări | A |
| `/label`, `/label/artists/[id]`, `/label/seats` | Panoul casei | A |

# 13 — Sinteza: ce adăugăm, ce îmbunătățim, ce luăm în calcul

> Sinteza fișierelor `09-research.md`, `10-prezentare.md`, `11-scenariu-global-records.md` și `12-grila-jurizare.md`, plus regulamentul HACKSTAGE.
> **Regula: nu scoatem nicio funcție din plan.** Tot ce e în `00-produs.md` rămâne. Aici sunt doar adăugiri, îmbunătățiri, ordinea de lucru și riscuri.
> Unde două fișiere se contrazic, acest document are ultimul cuvânt (ex. pitch-ul are 4 minute, nu 5).

---

## 1. Contextul care ne schimbă planul

| Ce | Detaliu | Sursa |
|---|---|---|
| **Organizatorul e Global Records Group** (site); regulamentul numește SELLY MEDIA NETWORK | Partenerii: Global Records, The Drop, NIBIRU, Beach, Please!, Selly Media Network, Vidra Productions, WBT, Honua Music Group | [hackstage.ai](https://hackstage.ai) |
| **Juriul** | 12 membri, după regulament (site-ul listează 14 nume, printre care The Motans, Alex Cotoi, Andrei Pitiș, Laurențiu Bălașa, Ștefan Lucian, Dan Oros, Andrei Șelaru). Fiecare criteriu e notat de la 1 la 4 | Art. 6 |
| **Criteriile** | Impact 30% · Funcționalitate 25% · Originalitate 20% · Aplicabilitate 15% · Prezentare 10%. La egalitate decide Impactul, apoi Funcționalitatea | Art. 6.2–6.3 |
| **Selecția intermediară** | Evaluatorii trec pe la echipe în timpul build-ului și aleg **maximum 11 echipe** pentru demo-ul live. Anunțul vine pe 13 dec., 10:00–11:00 | Art. 5.6 |
| **Pitch-ul** | **Maximum 4 minute + maximum 3 minute de întrebări.** Demo live | Art. 5.6 |
| **Predarea** | Link (prototip / repo / prezentare / video demo) **până pe 13 dec., ora 10:00**. Repo privat = acces de citire pentru juriu | Art. 5.5 |
| **Documentarea AI** | Descrierea trebuie să listeze librăriile, componentele open-source, dataseturile, tool-urile AI și ce parte e generată sau asistată de AI | Art. 5.2 |
| **Conținutul terților** | Fără muzică, imagini, voci sau nume de artiști fără permisiune, **cu excepția materialelor oferite de organizator, inclusiv de pe canalele oficiale ale artiștilor Global** | Art. 9.1 |
| **Conținutul AI** | Vocea sau imaginea unei persoane reale se poate genera doar pentru artiștii Global. **Conținutul AI trebuie etichetat** | Art. 9.2 |
| **Datele personale** | Fără date personale reale în tool-urile AI. Testele se fac pe date fictive | Art. 9.5 |
| **Exemplul „Jackpot” de pe site** | „Automated content for artists” (videouri UGC pentru TikTok și IG) | hackstage.ai |
| **Premiile** | 10.000 € / 3.000 € / 2.000 €. Sub media ponderată de 2,5 nu se dă premiul | Art. 7 |
| **Proprietatea intelectuală** | Proiectul rămâne al echipei. Organizatorul are opțiune de licență neexclusivă pentru 12 luni, la 1.000 € | Art. 8.4 |

**Consecința principală:** vorbim direct cu clientul. Global are peste 100 de artiști activi, lucrează în fiecare an cu cel puțin 10 artiști aflați la început (Global Records Academy) și are ~75M $ venituri în 2025. Pitch-ul devine „asta ați folosi mâine pentru artiștii mici din roster”.

---

## 2. Mesajul (nu se schimbă, se ascute)

**Poziționarea:**
> Backstage e managerul de marketing AI al artistului. Învață vocea lui reală din ce a postat deja, transformă data lansării într-un calendar de postări gata de aprobat și publicat, iar casei de discuri îi arată consistența și semnalele de breakout ale întregului roster.

**Trei idei pe care juriul le ține minte:**
1. **Problema e măsurată:**
   - 106.000 de piese noi pe zi, iar 88% nu ajung la 1.000 de ascultări;
   - 74,8% dintre muzicieni simt presiunea să facă video;
   - 61% își simt afectată sănătatea mintală;
   - chiar marketingul Global spune că artiștii se opresc din a posta după a treia zi.
2. **Nu suntem încă un generator de conținut.** Criticul refuză ce artistul n-ar face niciodată, iar fiecare idee e explicată cu datele lui.
3. **E un sistem în două părți, casa și artistul.** Campania casei intră direct în calendarul artistului, iar consistența și breakout-urile se întorc la casă.

**Formularea corectă despre creștere:**
> Backstage nu garantează un hit. Crește numărul de încercări și elimină greșelile care costă sigur: piese abandonate după 3 zile, pitch-uri ratate, săptămâni fără nicio postare.

---

## 3. Tot ce adăugăm sau îmbunătățim, pe zone

Legendă: **A** = Track A (UI, `apps/web`), **B** = Track B (API, worker, `packages/core`), **C** = schimbare de contract (aditivă, opțională). Prioritatea dă **ordinea de lucru**, nu ce se taie: **P1** = pe drumul demo-ului, **P2** = imediat după, **P3** = la final. Fiecare funcție are de la P0 un stub sau o simulare (`06-lucru-in-paralel.md`), deci **toate apar în aplicație** chiar dacă unele rulează pe date demo.

### 3.1 Calendarul și termenele lansării (`packages/core/src/rules`)

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 1 | Trimiterea la distribuitor: **R−35…R−42 recomandat**, R−28 minimum (avertisment galben sub R−35) | B | P1 | CD Baby Playbook 2026 |
| 2 | Pre-save la **R−28**. **Countdown Page doar pentru album/EP** și doar peste pragul de ascultători lunari; la single, link de pre-save | B, A | P1 | Spotify Countdown Pages |
| 3 | Pitch Spotify **cât de devreme se poate** (~R−21), cu **R−7 ca termen-limită dur, afișat roșu**: după el piesa nu mai intră pe Release Radar-ul followerilor | B, A | P1 | Spotify pitching |
| 4 | **Nou:** pitch Apple Music la **R−10** | B | P1 | Apple Music Pitch |
| 5 | **Nou:** trailer YouTube + Premiere programat la **R−14**. La R0, **un Short cu videoclipul legat ca „related video”** | B | P1 | YouTube for Artists |
| 6 | Ziua implicită de lansare: **vineri** (Release Radar se actualizează vinerea) | A, B | P1 | Spotify Release Radar |
| 7 | Snippet-urile încep de la ~R−21 (nu doar R−7) | B | P2 | Interspace / Symphonic |
| 8 | Menținerea extinsă până la **R+28** (piesa stă pe Release Radar până la 4 săptămâni; 96% din vizualizările unei postări vin în 10 zile) | B | P1 | Spotify, Metricool 2026 |
| 9 | **Nou:** fereastra **Marquee R+1…R+21** (doar dacă artistul e eligibil) și **Discovery Mode de la R+30** | B | P3 | Spotify Marquee / Discovery Mode |
| 10 | **Nou:** momente de nerefuzat din **festivalurile partenere** (slot la NIBIRU sau Beach, Please!), ca tip „gig” | B, A | P3 | Ne leagă de challenge-ul „Live & Festivals” |
| 11 | **Nou (roadmap):** modul „waterfall”, cu single-uri înlănțuite și avertismentul „reuse the ISRC” | — | roadmap | CD Baby waterfall |

**C:** câmpul `severity: "hard" | "recommended"` pe termenele lansării și `releaseType: "single" | "ep" | "album"` pe timeline.

### 3.2 Agenții AI (`packages/core/src/agents`)

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 12 | **Criticul verifică potrivirea, nu interzice formate.** Lista de formate interzise rămâne implicită, dar un format trece dacă artistul îl face deja, cu dovada în `dataRefs` (YouTube recomandă oficial POV și lip-sync artiștilor) | B | P1 | Ghidul YouTube pentru artiști |
| 13 | Fixture-ul trap conține **o idee „dance challenge on the chorus” respinsă**, cu motivul și `violated`, pentru demo | B | P1 | — |
| 14 | „Why this” **scurt** (o propoziție, o cifră), mereu cu sursa | B, A | P1 | arXiv 2508.03168 |
| 15 | Orele bune din persona se calculează din datele artistului. **Fallback la cold start: Sprout** (IG luni–joi 10–15, TikTok marți–joi 14–18), marcat ca atare | B | P2 | Sprout Social |
| 16 | Descrierile respectă `captionLength` și **maximum 3–5 hashtag-uri relevante**, fără #fyp | B | P1 | deja în `03-agenti-ai.md`, reconfirmat |
| 17 | Criticul rulează **live pe scenă** pe cel puțin un apel (restul pre-generat, ca să protejăm bugetul de ~100 $) | B | P1 | criteriul Funcționalitate |

### 3.3 Review și aprobare (UI)

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 18 | **Editare inline pe fiecare sugestie AI** (script, descriere, hashtag-uri), nu doar accept/reject. Edit-ul se salvează ca preferință | A, C | P1 | Control > explicație (arXiv 2508.03168) |
| 19 | Swipe doar pentru acțiunile reversibile, cu butoane vizibile ca alternativă și **undo** | A | P2 | SAP Fiori, Material |
| 20 | Badge-ul „Rejected by your manager” pe ideile tăiate de critic, cu motivul (vizibil în demo) | A | P1 | originalitate |

**C:** `editedByArtist: boolean` și `originalDraft` pe `planned_posts`.

### 3.4 Publicarea

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 21 | După Approve, **un confirm sheet scurt per platformă**, apoi Publish. „Un click” devine „Approve → Confirm”. Principiul D2 rămâne: aprobarea e a artistului, publicarea e automată | A | P1 | TikTok Content Sharing Guidelines |
| 22 | Pe TikTok, confirm sheet-ul conține câmpurile cerute de TikTok: privacy **fără valoare implicită**; comentarii, Duet și Stitch **oprite din start**; preview; toggle de conținut comercial; mențiunea „Music Usage Confirmation”; fără watermark adăugat de noi | A | P1 | idem |
| 23 | La demo: **TikTok ca SELF_ONLY sau draft**, IG și YouTube publice. Ideal **o postare reală, live, pe IG sau YouTube**, testată dinainte | B | P1 | Postările TikTok înainte de audit ies doar private |
| 24 | **Badge și toggle „AI-generated”** pe orice imagine generată (coperți, efecte), trimis în câmpul de etichetă AI al fiecărei platforme | A, B, C | P1 | Art. 9.2 + regulile TikTok, YouTube, Meta |
| 25 | **Roadmap:** re-editare nativă per platformă (nu același fișier peste tot; din 2026, Instagram nu mai recomandă non-followerilor conturile care doar repostează) | — | roadmap | Instagram 2026 |

**C:** `aiGenerated: boolean` pe media; `platformOptions` per platformă la publicare.

### 3.5 Daily și mascota

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 26 | **Maximum un push pe zi**, la ora aleasă de artist. Zilele fără nimic de făcut nu primesc push. Quiet hours și snooze | B, A | P2 | Fogg, Braze |
| 27 | O singură acțiune mică per push („approve 1 post”, „film 15s in the studio”), apoi **celebrare imediată** (mascota) | A | P1 | Fogg Tiny Habits |
| 28 | **Streak-ul se numără în săptămâni active**, nu în zile. O zi ratată nu rupe streak-ul; propunem „Move to tomorrow?” | B, A | P1 | Buffer 2025 (+450% engagement la 20+/26 săptămâni) |
| 29 | Ținta implicită: **3–5 postări pe săptămână** (2× creștere de followeri față de 1–2) | B | P2 | Buffer IG 2025 |

**C:** `weeksActive`, `weeksPlanned` în statistici.

### 3.6 Tools

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 30 | Auto shorts **pornesc pe refren, drop sau cel mai bun vers**, nu pe intro. Hook în primele 3 secunde | B | P2 | Instagram, feb. 2025 |
| 31 | Shorts **verticale, cu subtitrări arse**, 15–30 s implicit, maximum 60 s | B | P2 | Instagram, YouTube |
| 32 | Editorul (trim, crop 9:16, text) și generatorul de coperte rămân. Copertele primesc automat badge-ul AI (#24) | A, B | P3 | D4, D10 |
| 33 | Efectele AI rămân în plan, ca până acum (dacă rămâne timp) | B | P3 | D10 |

### 3.7 Analytics

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 34 | Pe lângă cele 3 carduri: **save rate, streams per listener, likes/shares per reach**, comparate cu **media artistului**, nu cu benchmark-uri din industrie | B, A | P2 | Spotify for Artists, Mosseri |
| 35 | **Feedback săptămânal pe limba artistului:** „Clipurile din studio au mers de 2× peste media ta. Fă încă unul.” | B | P2 | — |
| 36 | **Breakout Radar:** raportul 7 zile / 28 de zile plus z-score față de istoricul propriu, cu accelerarea săptămânală ca semnal secundar | B | P2 | Metoda Chartmetric |

### 3.8 Casa de discuri

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 37 | **Consistența ca „weeks active / planned”** în roster și în detaliile artistului | A, B | P1 | Buffer, scenariul Global |
| 38 | **Funcție nouă: „Push campaign to artist”.** Casa setează o dată campania lansării (data, sunetul TikTok, materialele aprobate, colaborările), care apare automat ca sloturi în calendarul artistului. Artistul aprobă, ca la orice postare | A, B, C | P1 | Ce ne diferențiază de echipele care fac doar tool-uri pentru artist |
| 39 | **„Where to put budget this week”:** Breakout Radar ordonat după accelerare, cu nota că bugetul de câteva mii de € pe piesă merge spre artiștii în creștere | A | P2 | Interviul Coțofană |
| 40 | **Vizualizare de cohortă**, pentru grupuri ca Global Records Academy: artiștii la început, urmăriți săptămână de săptămână | A, B | P3 | Global Records Academy |
| 41 | **Ecranul „Pilot”:** 20 de artiști față de un grup de control, cu KPI-urile de la secțiunea 6 (poate fi doar un slide) | A | P3 | `11-...` |

**C:** endpoint `POST /api/label/campaigns` (`{ artistId, releaseId, slots[] }`), care creează `planned_posts` cu `source: "label"`; câmpul `source` pe `planned_posts`.

### 3.9 Conformitate și predare

| # | Ce | Track | Prio | Sursa |
|---|---|---|---|---|
| 42 | README: secțiunile **„Built with”** și **„AI usage”** (Claude Code, Claude Opus 5.5 API, Zernio, ffmpeg, Higgsfield, shadcn etc. și ce e generat de AI) | A sau B | P1 | Art. 5.2 |
| 43 | **Demo-ul rulează pe fixture-uri fictive** sau pe materiale oferite de organizator. Nu trecem prin Claude handle-uri sau profiluri ale unor artiști reali în timpul evenimentului. Integrarea de scraping rămâne în cod, dezactivată pentru demo | B | P1 | Art. 9.5 |
| 44 | **Cerem organizatorului materiale de la un artist Global mic** pentru un al patrulea profil demo. Dacă le primim, el devine artistul principal din demo | om | P1 | Art. 9.1 |
| 45 | Acces de citire la repo pentru juriu, URL-ul de deploy, video-ul de backup | om | P1 | Art. 5.5 |

---

## 4. Cum facem totul fără să tăiem nimic

1. **Fiecare funcție există de la P0 ca stub sau simulare** (`06-lucru-in-paralel.md`). Ordinea P1 → P2 → P3 hotărăște doar ce trece primul de pe date demo pe implementarea reală.
2. **Checkpoint pentru evaluatorii intermediari:** flow-ul de 60 de secunde (Try demo → persona → review cu idee respinsă → calendar → panoul casei) trebuie să meargă pe URL-ul de deploy **cât mai devreme în noaptea asta**. Ei aleg din mers cine intră în finală.
3. **Badge-ul „Simulated” acoperă tot ce rulează încă pe date demo.** E deja principiul nostru, iar juriul îl citește ca onestitate.
4. **Subagenții** din `.claude/agents/` pot construi în paralel funcțiile P2 și P3 cât oamenii verifică drumul P1.
5. **Bugetul AI (~100 $):** rezultatele agenților pentru demo sunt pre-generate. Live rulează doar criticul și descrierea.

---

## 5. Pitch-ul final: 4 minute + 3 minute de întrebări

| Timp | Ce | Ținta din grilă |
|---|---|---|
| 0:00–0:25 | **Hook:** „106.000 de piese noi pe zi; 88% nu ajung la 1.000 de ascultări.” Plus citatul Global: *„foarte mulți artiști se opresc din a mai posta noua lor lansare după a treia zi”* | Impact |
| 0:25–0:50 | **Problema:** 74,8% simt presiunea să facă video (Berklee 2026), 61% își simt afectată sănătatea mintală (Ditto 2026), 89% nu folosesc niciun tool (Oxford 2026). Un social media manager costă 500 $+ pe lună | Impact |
| 0:50–1:05 | **Soluția** într-o propoziție (poziționarea) | Prezentare |
| 1:05–3:05 | **Demo live (2:00):** persona → timeline cu **criticul live** care respinge un dance challenge → calendarul cu R−7 roșu și R+28 → Today → Approve → Confirm → **publicare reală** pe IG/YouTube → panoul casei: consistență, Breakout Radar, **Push campaign** | Funcționalitate, Originalitate |
| 3:05–3:35 | **De ce noi:** criticul + sistemul în două părți. **Business:** artistul 15–20 $/lună (vs 500 $+ freelancer), casa pe locuri; costul nostru ~6–18 $/artist | Originalitate, Aplicabilitate |
| 3:35–4:00 | **Pilotul Global:** 20 de artiști mici, 12 săptămâni, cu grup de control. Închidere: *„Artiștii vor să facă muzică. Backstage face restul, în vocea lor.”* + QR | Impact, Aplicabilitate |

Detaliile scriptului demo și ale planului B sunt în `10-prezentare.md`, ajustate la 2:00.

### Întrebări pregătite (3 minute)

Cele 7 răspunsuri din `10-prezentare.md`, plus:
- **„Cum diferă de The Drop?”** Trebuie să aflăm întâi ce face exact The Drop (divizia de proiecte speciale a Global, pentru artiști și branduri).
- **„Respectați regulamentul cu datele?”** Da: fixture-uri fictive sau materiale oferite de organizator, conținutul AI e etichetat, iar datele reale vin doar prin OAuth.
- **„Ar crește artiștii?”** Formularea de la secțiunea 2, plus dovezile: Buffer (+450% engagement la consistență), Release Radar 4 săptămâni, 46% dintre independenți au văzut o postare care le-a crescut vizibil cifrele. Oferim pilotul ca să o dovedim.

---

## 6. Pilotul propus pentru Global

- **20 de artiști mici din roster, 12 săptămâni**, comparați cu un grup de control cu profil similar.
- **KPI-uri**, fiecare artist față de propria medie din cele 12 săptămâni dinainte:
  - săptămâni active din 12 și postări pe săptămână;
  - % lansări cu pitch trimis înainte de R−7;
  - postări în săptămânile R+1…R+4;
  - followeri TikTok/IG, ascultători lunari, save rate.
- **Pentru Global:** echipa de marketing nu mai sună artiștii, bugetul merge spre cei în accelerare, iar Academy primește date săptămânale.

---

## 7. Ce luăm în calcul (riscuri și cum le tratăm)

| Risc | Cât de grav | Ce facem |
|---|---|---|
| **Scope mare, 2 oameni, 24h** | Mare (Funcționalitate e 25%) | Nu tăiem nimic, dar lucrăm P1 → P2 → P3, cu stub-uri și „Simulated”. Drumul demo trebuie să meargă primul |
| **Selecția intermediară** (max. 11 echipe) | Mare | Flow-ul de 60 de secunde pe deploy cât mai devreme, plus o propoziție clară pentru evaluatori |
| **Concurența pe „Automated content for artists”** (exemplul de pe site) | Mediu | Pitch-ul pune în față criticul anti-influencer și legătura casă–artist, nu generarea |
| **SymphonyOS** (cel mai apropiat competitor) | Mediu | Ei fac reclame, pre-save și CRM; noi facem conținut organic, publicare și consistența roster-ului |
| **TikTok API:** postările ies private până la audit, max. 5 utilizatori în 24h | Mediu | Agregator auditat (Zernio) + confirm sheet conform. La demo, TikTok ca draft |
| **Spotify Web API:** din feb. 2026, Development Mode e limitat la 5 utilizatori și nu mai dă statistici | Mic | Spotify doar pentru identitate (D3). Cifrele vin din Chartmetric/Soundcharts sau manual |
| **Scraping-ul** (încalcă termenii platformelor + Art. 9.5) | Mediu | Dezactivat în demo. Pe produs: OAuth și API-uri oficiale |
| **Neîncrederea în AI** (80% vor muzica AI etichetată; sentimentul a scăzut în SUA în 2026) | Mediu | Nu generăm muzică sau fețe. AI-ul planifică și editează materialul artistului. Etichetăm tot ce e generat. Artistul aprobă tot |
| **Feed-ul aglomerat** (−31% vizualizări pe postare în 2026) | Mediu | Consistența singură nu ajunge: persona și criticul păstrează conținutul autentic |
| **Corelație ≠ cauzalitate** în studiile despre consistență | Mic, dacă îl spunem noi primii | Spunem „crește numărul de încercări”, nu „garantăm creșterea”. Propunem pilotul |
| **Bugetul Anthropic** (~100 $) | Mic | Output-uri pre-generate. Live rulează doar criticul și descrierea. Logăm în `agent_runs` |
| **Contradicții în regulament** (12 vs 14 jurați; organizatorul diferă pe site și în regulament; limita de echipe din 5.6) | Mic | Verificăm cu organizatorul dacă e relevant |
| **Pierderea licenței** (opțiunea de 1.000 € a organizatorului) | Informativ | Licența e neexclusivă; codul rămâne al nostru |
| **Cifrele despre Global** vin din fragmente MBW/Believe (paginile n-au putut fi deschise) | Mic | Pe slide le citam ca „MBW, feb. 2026” și nu le umflăm |
| **Studiile TikTok** (94%, 45%) sunt plătite de TikTok | Mic | Pe slide scriem „TikTok × Luminate” |

---

## 8. Întrebări deschise

- [ ] Organizatorul: primim materiale de la un artist Global mic pentru demo (Art. 9.1)?
- [ ] Ce face exact The Drop? (ca să răspundem la întrebarea „cum diferă”)
- [ ] Ce rol au jurații (cine e de la Global, cine e tehnic)? Ajustăm accentele.
- [ ] Pe ce telefon facem demo-ul, și avem proiector cu mirroring?

---

## 9. Checklist cu ore (build: 12 dec. 10:00 → 13 dec. 10:00)

| Până la | Ce |
|---|---|
| Acum | Push pe `main` cu planul nou. Îl anunțăm pe Dennis (secțiunile 3.1, 3.2, 3.4, 3.8 și contractele C) |
| Acum | Întrebarea către organizator (#44) |
| ~20:00 | Drumul P1 funcțional local (fixture-uri + criticul real) |
| ~24:00 | **Deploy + flow-ul de 60 de secunde pe URL**, pentru evaluatorii intermediari |
| ~04:00 | P2 integrat (shorts, analytics, Breakout Radar, push) |
| ~07:00 | P3 (coperți, Marquee/Discovery Mode, festivaluri, cohortă), README „Built with” / „AI usage” |
| ~08:00 | Video-ul de backup, deck-ul de 6 slide-uri, repetiția pitch-ului de 4:00 (2×) |
| **10:00** | **Linkul predat** (deploy + repo cu acces pentru juriu + video) |
| 11:00 | Demo live în fața juriului (dacă suntem selectați) |

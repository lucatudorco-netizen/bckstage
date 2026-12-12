# 12 — Backstage verificat pe grila HACKSTAGE

Sursa: [hackstage.ai/rules](https://hackstage.ai/rules) și [hackstage.ai](https://hackstage.ai), citite pe 2026-12-12. Finalul regulamentului (Art. 12.6 și după) n-a putut fi citit integral; cine are nevoie de el îl verifică pe site.

## Ce am aflat din regulament și ne schimbă planul

| Fapt | Ce înseamnă pentru noi |
|---|---|
| **Site-ul spune „Organised by Global Records Group”** (regulamentul numește organizator SELLY MEDIA NETWORK; partenerii sunt Global Records, The Drop, NIBIRU, Beach, Please!, Selly, Vidra, WBT, Honua) | Scenariul Global Records (`11-...`) **nu mai e ipotetic: vorbim chiar cu clientul.** Pitch-ul se adresează direct lor: „asta ați folosi mâine pentru artiștii mici din roster”. |
| **În juriu, de pe site:** Laurențiu Bălașa, Alex Cotoi, Ștefan Lucian, **The Motans**, Dan Oros, Andrei Pitiș, Andrei Șelaru și alții (14 nume pe site, 12 în regulament) | The Motans sunt artiști Global. Managerul lor de proiect, Alex Coțofană, e cel care a spus că artiștii „se opresc din a posta după a treia zi”. Juriul are și artiști, deci produsul trebuie să arate ca ceva ce un artist chiar ar folosi. |
| **Pitch: maximum 4 minute + 3 minute de întrebări** (Art. 5.6) | `10-prezentare.md` era pe 5 minute. Îl tăiem la 4 (mai jos). |
| **Selecție intermediară:** evaluatorii trec pe la echipe în timpul build-ului și aleg **maximum 11 echipe** pentru demo-ul live, după aceleași criterii. Selecția se anunță pe 13 dec., 10:00–11:00 | Trebuie să avem **un flow de 60 de secunde care merge** și o propoziție clară **cu mult înainte de dimineață**, nu doar la final. Fără selecție nu ajungem în fața juriului. |
| **Predarea:** link (prototip / repo / prezentare / video) **până pe 13 dec., ora 10:00**. Dacă repo-ul e privat, juriul trebuie să aibă acces de citire (Art. 5.5) | Deadline dur. Pregătim URL-ul de deploy, accesul la repo și video-ul de backup. |
| **Art. 5.2:** descrierea proiectului trebuie să listeze librăriile, componentele open-source, dataseturile, tool-urile AI și ce parte e generată sau asistată de AI | Facem o secțiune „Built with” în README: Claude Code, Claude Opus 5.5 API, Zernio, ffmpeg, Higgsfield etc. |
| **Art. 9.1:** fără muzică, imagini, voci sau nume de artiști fără permisiune, **cu excepția materialelor oferite de Organizator, inclusiv de pe canalele oficiale ale artiștilor Global Records** | Putem cere organizatorului materiale de la un artist Global pentru demo. **Ar fi cel mai puternic demo posibil.** Altfel rămânem pe artiștii fictivi. |
| **Art. 9.2:** generarea AI a vocii sau imaginii unei persoane reale e permisă doar pentru artiștii Global. **Conținutul generat de AI trebuie etichetat** | Copertele generate primesc badge-ul „AI-generated” în UI și la publicare. |
| **Art. 9.5:** fără date personale reale în tool-urile AI. Testele se fac pe date fictive | Nu băgăm în Claude handle-urile unor artiști reali, nici scraping de pe profiluri reale, în timpul hackathonului. Demo-ul rămâne pe fixture-uri fictive sau pe materialele oferite de organizator. **ScrapeCreators pe artiști reali iese din demo.** |
| **Art. 5.2:** nu se acceptă produse construite înainte de eveniment | Suntem ok: repo-ul a pornit azi, iar planul și research-ul sunt permise. |
| **Site-ul, la „Jackpot”: „Automated content for artists”** (videouri UGC pentru TikTok și IG) | Bine: suntem exact pe zona pe care o vor. Rău: **multe echipe vor face generatoare de conținut**, deci originalitatea trebuie să vină din altă parte (mai jos). |
| **Premiile:** 10.000 € / 3.000 € / 2.000 €. Sub 2,5 medie ponderată nu se dă premiul (Art. 7.7) | — |
| Dreptul de autor rămâne al echipei. Organizatorul are opțiune de licență neexclusivă, 1.000 € (Art. 8.4) | De știut, nu e o problemă. |

---

## Scorul pe grilă (estimarea mea, 1–4)

| Criteriu | Pondere | Azi | După îmbunătățiri | De ce |
|---|---|---|---|---|
| **Impact** | 30% | 3 | **4** | Problema e dovedită solid (`09`). Dar impactul e doar afirmat: lipsesc un artist Global concret și o cifră de impact pentru casă. |
| **Funcționalitate** | 25% | 2–2,5 | **3,5** | Cel mai mare risc. Scope-ul e uriaș pentru 2 oameni în 24h: onboarding, 4 agenți, calendar, daily, 3 tools, analytics, panoul casei, PWA, push. Juriul punctează **ce merge live**, nu ce e planificat. |
| **Originalitate** | 20% | 2,5 | **3** | „Automated content for artists” e chiar exemplul de pe site, iar SymphonyOS există deja. Ce ne diferențiază: criticul anti-influencer, persona din date și legătura casă–artist. |
| **Aplicabilitate** | 15% | 3 | **3,5–4** | Avem costuri reale (Zernio ~6–18 $/artist), model pe locuri și riscurile de API acoperite. Lipsește legătura cu fluxul de lucru real al Global. |
| **Prezentare** | 10% | 3 | **3,5** | Structura e bună, dar trebuie tăiată la 4 minute. |
| **Medie ponderată** | | **~2,7** | **~3,6** | Pragul de premiu e 2,5. |

---

## Ce îmbunătățim, pe criterii

### Impact (30%): îl facem concret pentru Global

1. **Demo pe un artist Global, nu pe „trap fictiv”.** Întrebăm organizatorul (Art. 9.1) dacă primim materiale de pe canalele oficiale ale unui artist mic din roster. Dacă da, artistul de demo devine un artist Global real, cu acordul lor. Dacă nu, păstrăm artiștii fictivi și le dăm profiluri credibile pentru piața din România.
2. **Impactul pentru casă, în cifre:**
   - „1 marketing manager urmărește azi câțiva artiști. Cu Backstage, vede 30 într-un ecran.”
   - „Bugetul de câteva mii de € pe piesă merge acolo unde Breakout Radar arată accelerare.”
3. **Impactul pentru artist, în timp:** „De la ~X ore pe săptămână de gândit ce postez, la 15 minute pe zi.” X îl spunem doar dacă avem o sursă. OII spune că 23% își petrec peste jumătate din timpul de lucru pe social media.
4. **Slide-ul de pilot** (din `11-...`): 20 de artiști Global, 12 săptămâni, cu grup de control. Le oferim un experiment măsurabil, nu doar o promisiune.

### Funcționalitate (25%): un singur drum care merge perfect

**Golden path-ul** (ce trebuie să meargă 100% live, în ordinea priorității):

1. Try demo → persona (citește din fixture, dar arată real).
2. **New timeline → generating cu un apel real la Claude → review** cu o idee respinsă de critic. Măcar criticul rulează **live pe scenă**, ca să se vadă că nu e mock.
3. Calendarul cu termenele lansării (R−7 roșu, R+28).
4. Post today → descriere generată → Approve → confirm → Publish. **Ideal o postare reală, live, pe IG sau YouTube**, testată dinainte. Dacă nu merge, intră statusul simulat.
5. Panoul casei: roster cu consistența + Breakout Radar.

**Nu tăiem nimic** (decizia din 2026-12-12). Restul funcțiilor rămân în plan și se construiesc după drumul de demo, în ordinea P2 → P3 din `13-sinteza.md`, cu stub-uri și badge-ul „Simulated” până trec pe implementarea reală.

### Originalitate (20%): nu suntem „încă un generator de conținut”

Celelalte echipe vor genera conținut. **Noi îl filtrăm și îl legăm de muzică:**

1. **Criticul anti-influencer, pus în centrul pitch-ului.** „Orice AI îți propune un dance challenge. Al nostru știe că tu n-ai face asta niciodată.” În demo arătăm respingerea pe ecran.
2. **Sistem în două părți: casa și artistul.** Celelalte echipe vor face un tool fie pentru artist, fie pentru casă. Noi facem amândouă, legate:
   - **Campania casei** intră direct în calendarul artistului (funcția nouă din `11-...`, cu buton la casa demo);
   - consistența și Breakout Radar se întorc la casă.
3. **Calendarul pornește de la lansare, nu de la trenduri:** termenele Spotify și Apple calculate exact, plus momentele de nerefuzat (praguri, aniversări, concerte).
4. *Opțional, dacă e timp:* momentele de nerefuzat includ și festivalurile partenere (sloturi NIBIRU sau Beach, Please!). Ne leagă de challenge-ul „Live & Festivals” fără să construim o funcție nouă.

### Aplicabilitate (15%): arătăm că intră în Global mâine

- Slide de business: costul pe artist, prețul pe loc și ce înlocuiește (WhatsApp, Excel, telefoane date artiștilor).
- Riscurile de API (TikTok audit, Spotify) cu soluțiile lor, spuse înainte să întrebe juriul.
- **Conformitate:** etichetăm conținutul AI, publicăm doar după aprobare, iar datele reale vin prin OAuth. Din regulament reiese că organizatorului îi pasă de asta (Art. 9).

### Prezentare (10%): 4 minute

| Timp | Ce |
|---|---|
| 0:00–0:25 | Hook: 106.000 de piese pe zi, plus citatul Coțofană (Global): „artiștii se opresc din a posta după a treia zi” |
| 0:25–0:50 | Problema: 74,8% simt presiunea să facă video, 61% își simt afectată sănătatea mintală. Artistul mic n-are echipă |
| 0:50–1:05 | Soluția într-o propoziție |
| 1:05–3:05 | **Demo live (2:00):** persona → timeline cu criticul live → calendar → publicare → panoul casei |
| 3:05–3:35 | De ce noi (criticul + sistemul în două părți) și business (locuri, cost) |
| 3:35–4:00 | Pilotul Global: 20 de artiști, 12 săptămâni. Închidere |

Cele 3 minute de întrebări: răspunsurile pregătite sunt în `10-prezentare.md`. Adăugăm:
- „Cum diferă de The Drop?” (divizia de proiecte speciale a Global). Trebuie să aflăm întâi ce face The Drop exact.
- „Respectă regulamentul datele?” Da: fixture-uri fictive sau materiale oferite de organizator, iar conținutul AI e etichetat.

---

## Ce facem acum (în ordine)

1. [ ] **Întrebăm organizatorul** dacă primim materiale de la un artist Global mic pentru demo (Art. 9.1). Răspunsul schimbă fixture-ul principal.
2. [ ] **Înghețăm golden path-ul** de mai sus și îl anunțăm lui Dennis: ce intră, ce se taie.
3. [ ] Avem un flow de 60 de secunde funcțional pentru evaluatorii intermediari, cât mai devreme în noaptea asta.
4. [ ] README: secțiunea „Built with” și „AI usage” (Art. 5.2).
5. [ ] Badge-ul „AI-generated” pe orice imagine generată (Art. 9.2).
6. [ ] Scoatem scraping-ul pe artiști reali din fluxul de demo (Art. 9.5).
7. [ ] Butonul „Push campaign to artist” la casa demo (funcția nouă, are nevoie de un endpoint Track B).
8. [ ] Deploy-ul, accesul de citire la repo pentru juriu, linkul predat **înainte de 13 dec., 10:00**. Video-ul de backup.
9. [ ] Tăiem pitch-ul la 4:00 și îl repetăm de 2 ori.

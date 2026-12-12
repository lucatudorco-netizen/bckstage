# 10 — Planul prezentării

> **Actualizare:** regulamentul HACKSTAGE dă **maximum 4 minute + 3 minute de întrebări**. Structura finală pe 4 minute e în `13-sinteza.md` (secțiunea 5). De aici se păstrează scriptul demo-ului (de comprimat la 2:00), planul B și răspunsurile pentru juriu.
> Toate cifrele de mai jos au sursa în `09-research.md`. Pe slide scriem sursa mică, în colț.

## Firul roșu

**Artiștii au ajuns să lucreze ca agenții de marketing ale propriei lor muzici. Backstage le dă un manager de marketing care îi cunoaște, nu un influencer.**

Trei idei pe care juriul trebuie să le țină minte:
1. Problema e uriașă și măsurată: 106k piese pe zi, 74,8% simt presiunea să facă video, 61% își simt afectată sănătatea mintală.
2. Diferența noastră e **criticul**: AI-ul refuză ce artistul n-ar face niciodată și explică fiecare idee cu datele artistului.
3. Banii vin de la casele de discuri: ele cheltuie 8,1 mld. $ pe A&R și marketing și n-au niciun tool care să le arate consistența roster-ului.

---

## Structura inițială (5:00, înlocuită de `13-sinteza.md` §5)

| # | Timp | Slide | Ce se spune (pe scurt) | Vizual |
|---|---|---|---|---|
| 1 | 0:00–0:20 | **Hook** | *„În fiecare zi apar 106.000 de piese noi pe Spotify. 88% nu ajung niciodată la 1.000 de ascultări.”* | Un singur număr uriaș: **106.000 / zi** |
| 2 | 0:20–0:50 | **Problema are o față** | Citatul Halsey: *„I just want to release music, man… I'm tired.”* FKA twigs și Florence au spus același lucru. Azi, 3 din 4 muzicieni simt presiunea să fie creatori de video, nu muzicieni. | Citatul + 74,8% (Berklee 2026) + 61% (Ditto 2026) |
| 3 | 0:50–1:15 | **De ce acum** | 94% dintre hiturile globale din 2025 au pornit pe TikTok. Dar 89% dintre muzicieni nu folosesc niciun tool, iar un social media manager costă 500–5.000 $ pe lună. Artistul independent n-are nici bani, nici echipă. | 3 cifre în coloană: 94% · 89% · 500 $+ |
| 4 | 1:15–1:45 | **Soluția** | Backstage e un manager de marketing AI în buzunar. Învață cine ești din ce ai postat deja, îți face calendarul pornind de la data lansării, îți spune ce să postezi azi și de ce, iar tu aprobi și publici dintr-un click. | Telefonul cu Home + mascota |
| 5 | 1:45–4:15 | **DEMO LIVE** | Vezi scriptul de mai jos | Telefonul, mirror sau laptop în format mobil |
| 6 | 4:15–4:35 | **De ce noi, nu Later + ChatGPT** | Schedulerele nu știu de lansare. Analytics-ul spune ce s-a întâmplat, nu ce să faci. SymphonyOS face reclame, nu conținut. Noi facem planul, ideea, verificarea, clipul și publicarea. | Tabelul cu 4 competitori (din 09-research B2), cu ✓/✗ |
| 7 | 4:35–4:50 | **Business** | Artistul ~15–20 $/lună, de 25× mai puțin decât un freelancer. Casa de discuri cumpără locuri. Costul nostru: ~6–18 $ pe artist. Casele cheltuie 8,1 mld. $ pe A&R și marketing. | Două prețuri + costul |
| 8 | 4:50–5:00 | **Închidere** | *„Artiștii vor să facă muzică. Backstage face restul, în vocea lor.”* | Logo + QR către PWA (demo fără login) |

---

## Scriptul demo-ului (2:30)

Folosim modul demo (D11), fără login și fără risc de rețea. **Artistul de demo: trap underground**, pentru că acolo contrastul cu „influencerul” e cel mai clar.

| Timp | Ecran | Ce arătăm | Ce spunem |
|---|---|---|---|
| 0:00 | `/` → Try demo → Trap | Un tap, intrăm direct | „Zero conturi, zero setup.” |
| 0:10 | `/onboarding/profile` (persona) | Pilonii de conținut cu dovezi, `neverDoes`, **selfVsData** | „AI-ul a citit 40 de postări. Artistul zice că face mult studio, dar datele arată că studio-ul merge de 2× peste medie și el îl postează rar.” |
| 0:35 | `/timeline/new` | Release campaign, data lansării (o vineri) | „Avem un single peste 4 săptămâni.” |
| 0:45 | `/timeline/[id]/generating` | Pașii agenților + un pop-up cu întrebare („Do you have studio footage?”) | „Patru agenți lucrează. Când le lipsește ceva, te întreabă.” |
| 1:05 | `/timeline/[id]/review` | Card cu **„why this” + sursa**. Arătăm o idee **respinsă de critic**: „dance challenge on the chorus → rejected: not in your pillars” | **Momentul-cheie:** „Asta e diferența. Orice AI îți propune un dance challenge. Al nostru știe că tu n-ai face asta niciodată.” |
| 1:30 | `/calendar` | Termenele lansării calculate automat: pitch Spotify cu **R−7 marcat roșu**, pitch Apple, momentul de nerefuzat („Track X passed 50k”) | „43% dintre artiștii independenți nu știu cum se trimite o piesă la playlisturi. Aici e în calendar, cu termenul limită.” |
| 1:50 | Push-ul mascotei → `/post/[id]` | Upload → descriere generată în vocea lui (2-3 cuvinte, fără #fyp) → Approve → confirm → Publish | „Aprobă. Un click. Gata pe TikTok, IG și YouTube.” |
| 2:10 | `/label` | Roster: consistența (săptămâni active / planificate) + **Breakout Radar** | „Iar casa de discuri vede, în sfârșit, cine muncește și cine explodează, fără să-și sune artiștii.” |
| 2:30 | — | — | Trecem la slide-ul 6 |

**Badge-ul „Simulated”:** îl lăsăm vizibil și îl pomenim o dată: „fiecare cifră are sursa și data; ce e demo scrie Simulated”. Juriul o să vadă asta ca seriozitate, nu ca minus.

### Plan B pentru demo

- **Video înregistrat** cu tot flow-ul (screen recording de pe telefon, 2:30), pornit dacă pică ceva. Îl facem în ora 20–22.
- Datele demo vin din fixture-uri, deci nu depindem de rețea. Testăm pe telefonul de prezentare, cu PWA-ul instalat.
- Rezultatele agenților pentru demo sunt pre-generate (economisim și din cei ~100 $).

---

## Întrebări probabile din partea juriului

| Întrebare | Răspuns |
|---|---|
| „Nu e doar Later + ChatGPT?” | Later nu știe că ai o lansare, iar ChatGPT nu știe cine ești. Noi pornim de la datele tale reale, calculăm termenele lansării, criticul taie ce nu ți se potrivește, apoi tăiem clipurile și publicăm. Azi asta înseamnă 3-4 tool-uri separate. |
| „Fanii urăsc conținutul AI.” | Fanii nu vor muzică generată de AI (80% vor etichetă, Deezer/Ipsos). Noi nu generăm muzică și nu generăm fața artistului. Planificăm și edităm filmările lui, iar el aprobă tot. 87% dintre artiști folosesc deja AI în workflow. |
| „Ce faceți dacă TikTok sau Spotify vă taie accesul?” | Publicăm printr-un agregator auditat (Zernio), cu OAuth. Pe TikTok avem fallback la draft. Spotify e doar pentru identitate; cifrele vin din API-uri plătite (Chartmetric/Soundcharts) sau sunt introduse manual. Aplicația merge și fără nicio cheie. |
| „Artiștii n-au bani. Cine plătește?” | Artistul plătește puțin (15–20 $ vs 500 $+ pentru un freelancer). Venitul vine de la casele de discuri, pe locuri: ele cheltuie 8,1 mld. $ pe A&R și marketing, iar azi niciun tool nu le arată consistența roster-ului. |
| „SymphonyOS face asta deja.” | SymphonyOS face reclame, pre-save și CRM pentru fani, la 49–100 $ pe artist. Pe pagina lor de prețuri nu apar publicarea, criticul față de personaj sau clipurile din videoclip. Noi suntem pe conținutul organic, ei pe reclame plătite. |
| „De ce o echipă din România?” | România a avut cea mai mare creștere a veniturilor din muzica înregistrată din UE în 2025 (+16,1%, IFPI), iar „Dame Un Grrr” a ajuns #1 global pe TikTok. Pornim cu casele din CEE, pentru care Chartmetric la 117–150 $/loc e scump. |
| „Cum știți că recomandările sunt bune?” | Fiecare recomandare citează datele artistului (`dataRefs`). Rulăm criticul pe 3 profiluri diferite și verificăm că nicio idee de influencer nu trece. Ce respinge artistul intră în profilul lui. Măsura succesului după lansare: săptămâni active și save rate față de media proprie. |

---

## Ce mai trebuie făcut pentru prezentare

- [ ] Aflăm formatul exact: durata, criteriile de jurizare, juriul. Ajustăm structura.
- [ ] Deck-ul: 8 slide-uri, în același design system ca aplicația (`07-track-a.md`), cu mascota pe slide-ul 4 și 8.
- [ ] Decidem ce corecturi din `09-research.md` C1–C2 intră azi (recomandat: termenele C1, confirm sheet-ul pentru TikTok, streak-ul pe săptămâni, „why” + edit inline).
- [ ] Ne asigurăm că fixture-ul trap conține: o idee „dance challenge” respinsă de critic, un `selfVsData` clar, un moment de nerefuzat și un artist în Breakout Radar la casa demo.
- [ ] Înregistrăm video-ul de backup (ora 20–22).
- [ ] Repetăm pitch-ul de 2 ori, cu cronometru.
- [ ] QR-ul către PWA pe ultimul slide.

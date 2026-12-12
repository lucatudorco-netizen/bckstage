# 17 · Demo pentru juriu (3 min + 2 min întrebări)

Regula de bază: **niciun loading screen pe scenă.** Ce durează (planul) pornește devreme și îl arătăm când e gata; între timp vorbim peste ecrane care au deja date.

## Două conturi pe același iPhone

Pe iOS, aplicația instalată pe Home Screen și Safari **nu împart login-ul**. Folosim asta:

| Unde | Cont | La ce folosește |
|---|---|---|
| **Safari** | cont nou, creat live în fața juriului, cu handle-urile lui 6teenmolly | arătăm onboarding-ul: conectare → analiză (instant, din cache-ul de azi) → rider |
| **Aplicația de pe Home Screen** | contul principal al lui 6teenmolly, pregătit dinainte | plan generat, postarea de azi cu video, cont de test TikTok conectat prin Zernio, coperți, Content refresh |

Comutăm între ele cu swipe pe bara de jos a iPhone-ului.

## Scenariul (3:00)

| Timp | Ecran | Ce spunem | Ce apăsăm |
|---|---|---|---|
| 0:00–0:20 | Welcome (mascota) | Problema: artiștii la început n-au manager, iar după datele lui Alex (Global Records) se opresc din promovat o piesă după 3 zile. Backstage e managerul lor de marketing, construit din datele lor. | – |
| 0:20–0:50 | **Safari**: Signup → Connect → Analyzing → Rider | „Îl conectăm pe 6teenmolly, artist real, cu acordul lui.” Rider-ul: vocea lui, ce postează, cele mai bune postări, ce date lipsesc. **Fiecare cifră are sursă și dată.** | signup, handle-urile, Continue, cele 5 întrebări (răspunsuri pregătite) |
| 0:50–1:05 | **App**: Create → New plan | „Cerem un plan pentru albumul Pretty Boy Music.” Managerul pune 1-2 întrebări în primele secunde. | wizard, Make my plan, răspundem la întrebare. **Planul rulează în fundal.** |
| 1:05–1:45 | Analytics → Best songs → Tools | Piesele reale de pe Spotify, cu coperți; Content refresh: clipuri noi din videoclipurile pe care le are deja („n-ai timp să filmezi”); coperți AI etichetate. | scroll Analytics, Tools → Content refresh (clipuri deja generate), Album cover (deja generate) |
| 1:45–2:20 | Review (carduri) | „O idee pe ecran: ce filmezi, de ce, din ce date.” Swipe accept, reject cu motiv; **„Ideas your manager cut”**: criticul taie skit-urile, dance challenge-urile, tot ce nu face artistul deja. | swipe ×3, reject cu motiv, deschidem „cut” |
| 2:20–2:45 | Postarea de azi | Video încărcat (sau clipul din arhivă), descrierea scrisă din postările lui, **un click → publicat** pe TikTok (contul nostru de test). Nimic nu pleacă fără aprobarea artistului. | Publish, apare statusul „posted” cu link |
| 2:45–3:00 | Label (dacă e timp) | Casa de discuri vede tot roster-ul: cine se ține de plan, Breakout Radar. Închidere: „Un manager de marketing pentru fiecare artist, la prețul unui abonament.” | `/dev` → Label, sau o captură |

**Plan B, dacă planul nu e gata la 1:45:** pe contul principal există deja un plan generat la repetiție, deschis din Calendar → o postare → planul. Zicem „live durează ~1 minut, iată unul făcut mai devreme”.

## Pregătire (înainte să intrăm)

- [ ] iPhone: aplicația instalată (Share → Add to Home Screen), logat pe contul principal al lui Molly.
- [ ] Contul principal: onboarding gata, un plan acceptat, postarea de azi cu video atașat, contul de test TikTok conectat prin Zernio (Profile → TikTok).
- [ ] Content refresh rulat o dată pe contul principal (arhivă importată, 2-3 clipuri gata).
- [ ] Coperți generate o dată pentru Pretty Boy Music.
- [ ] Analiza lui Molly rulată în ultimele 24 h, ca signup-ul live să fie instant.
- [ ] Răspunsurile la cele 5 întrebări scrise pe o foaie: obiectiv, ani de muzică, lansarea (Pretty Boy Music), 3 cuvinte, ce nu face niciodată.
- [ ] iPhone pe **Do Not Disturb**, luminozitate maximă, baterie peste 50%.
- [ ] Repetiție completă cronometrată, cel puțin o dată, pe exact acest drum.

## Proiectarea de pe iPhone

Cel mai sigur: **cablu + QuickTime pe Mac**.
1. Leagă iPhone-ul la Mac cu cablu. Pe iPhone: „Trust this computer”.
2. Pe Mac: QuickTime Player → File → New Movie Recording.
3. Lângă butonul roșu, săgeata → la Camera alegi **iPhone-ul**. Ecranul telefonului apare live pe Mac.
4. Mac-ul pe proiector (HDMI sau AirPlay), fereastra QuickTime pe tot ecranul.

Alternativă fără cablu: aplicația **iPhone Mirroring** din macOS (controlezi telefonul de pe Mac). Merge doar cu telefonul blocat lângă Mac. Pentru demo e mai sigur cablul: nu depinde de Wi-Fi-ul de la eveniment.

## Întrebări probabile (2 min)

- **De unde vin datele?** Din conturile publice (ScrapeCreators, Apify, YouTube API) și din conturile conectate prin Zernio. Fiecare cifră are sursa și data pe ea; ce lipsește spunem pe față.
- **Nu e doar un ChatGPT cu prompt?** Planul pornește din postările artistului: fiecare idee citează datele lui, iar un al doilea agent (criticul) taie ce nu face artistul deja. Termenele și statisticile sunt cod determinist, nu AI.
- **Postează singur?** Nu. Artistul aprobă fiecare postare; după aprobare, publicarea e un click.
- **Modelul de business?** Abonament pentru artist; casele de discuri plătesc pe locuri (seats) pentru tot roster-ul.
- **Cât costă rularea?** Un plan ~$1-2 în Claude (modul rapid costă dublu), o analiză ~$0,40, 4 coperți ~$0,14.

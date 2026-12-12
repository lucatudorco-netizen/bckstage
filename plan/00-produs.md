# 00 — Produsul

> Sursa de adevăr pentru ce construim: **board-ul Miro „BckStage”** + deciziile din acest fișier.
> Brief-ul vechi al lui Dennis e doar context. Nu ne leagă nici de stack, nici de restricții.

## Ce e Backstage

Un manager de marketing AI pentru artiști, în buzunar. Artistul trebuie să-l folosească la fel de simplu ca pe o discuție cu managerul lui.

- **Pentru artist:** control și claritate asupra creșterii lui online. Știe ce să posteze, când, de ce și cât a crescut.
- **Pentru casa de discuri:** o metodă sigură de a verifica progresul artiștilor din roster. Vede cât postează, calendarul și ce cifre ating.

## Principii (nu le negociem)

1. **Simplu pentru artist.** Mobile-first: fiecare ecran are o singură acțiune principală.
2. **Manager de marketing, nu influencer.** Recomandările pleacă din muzica, datele și personajul artistului. Ce trend nu se potrivește personajului nu intră.
3. **Fiecare recomandare spune de ce**, cu date ale artistului: „postările tale din studio au mers de 2× peste medie”.
4. **Criticul (Agent 2) respinge** ce artistul n-ar face niciodată. Scheciurile, fit check-urile, provocările de dans și POV-urile sunt interzise, dacă nu sunt deja în stilul lui.
5. **Artistul aprobă tot.** Nimic nu se publică fără aprobarea lui explicită. După aprobare, publicarea e **un singur click** pe toate platformele selectate.
6. **Fiecare cifră afișată are sursa și data.** Datele simulate sau de demo poartă badge-ul „Simulated”. Ce lipsește spunem că lipsește, nu ghicim.
7. **Ce respinge artistul învață aplicația.** Motivul respingerii intră în profilul lui.

## Decizii luate (2026-12-12)

| # | Subiect | Decizie |
|---|---|---|
| D1 | Datele de pe TikTok/IG | Căutăm o variantă viabilă și nu excludem nimic (scraping inclus). Detalii în `05-integrari.md` |
| D2 | Postarea | Automată: artistul aprobă, apoi un click publică pe toate platformele selectate, printr-un serviciu de postare unificat |
| D3 | Login-ul Spotify | Folosit doar pentru identitate și legarea profilului de artist. Cifrele vin din alte surse |
| D4 | Tools | Intră atât editorul video, cât și generatorul de coperte de album |
| D5 | Momente de nerefuzat | Intră în calendar: praguri de streamuri, aniversări de lansare, concerte |
| D6 | NIBIRU vs Beach, Please! | **Nu intră** |
| D7 | Platforma | Construim **doar formatul de telefon**. Pe desktop, același layout centrat (max ~480px). La final, PWA instalabil din browser, fără App Store |
| D8 | Baza de date și hosting | PostgreSQL, pe un server Hetzner |
| D9 | Buget | Doar Anthropic (~100 $ credit API). Restul serviciilor: free tier sau cumpărate punctual, după research |
| D10 | Editorul video | Obligatoriu: (a) un videoclip muzical devine 3-5 clipuri verticale scurte; (b) trim, crop 9:16 și text. Efectele AI doar dacă rămâne timp |
| D11 | Demo fără login | Da: 3 artiști de demo cu profiluri diferite plus un cont de casă de discuri, accesibile dintr-un buton |
| D12 | Casa de discuri | Model de abonament cu locuri (ex. 100 de locuri). Casa invită artiștii. Are login separat de admin |
| D13 | Limba interfeței | Engleză |
| D14 | Mascota | Rămâne de stabilit (nume și design). Până atunci folosim un placeholder |
| D15 | Ordinea editorului video | Editorul video (auto shorts + trim/crop/text: B8 și partea video din A9) se face **la final**, după ce restul aplicației merge. Generatorul de coperte rămâne la locul lui. Până atunci, „Edit in Tools” din Post today poate lipsi sau duce la un ecran „coming soon” |

## Ce intră azi

- Onboarding: conectarea conturilor, cele 4-5 întrebări, profilul artistului făcut de AI (fișa personajului)
- Mainpage: 3 carduri de cifre, obiectivul, calendarul
- Crearea unui timeline: wizard, agenți, loading cu întrebări pop-up, apoi acceptarea sau respingerea postărilor
- Calendar cu termenele lansării (calculate înapoi de la data lansării) și momentele de nerefuzat
- Daily: mascota cu remindere, pop-up-ul „post today” cu upload, descriere și hashtag-uri generate, aprobarea și publicarea cu un click
- Tools: clipuri scurte automate, editorul simplu, generatorul de coperte
- Analytics: actualizat în fiecare dimineață, cu creșterea, progresul spre obiectiv, artiștii care explodează și trendurile care se potrivesc
- Panoul casei de discuri: locuri, invitații, roster, detaliile fiecărui artist, Breakout Radar
- Modul demo

## Ce nu intră azi

- Comparația de festivaluri
- Plățile reale pentru abonamente (locurile se setează manual)
- Aplicațiile native din App Store sau Play Store

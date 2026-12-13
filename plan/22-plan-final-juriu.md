# 22 · Planul final: ce înțelege juriul în 3 minute (13 dec)

Un singur cont, Holy Molly. Aplicația trebuie să spună singură, în ordinea asta, patru lucruri:

1. **Te cunoaște** din ce postezi deja (profil din date reale, cu sursă și dată).
2. **Îți spune ce să postezi** și de ce (plan + critic, pe datele tale).
3. **Îți face clipul** din video-urile pe care le ai deja (Reîmprospătare cu AI, apoi Editor).
4. **Publici dintr-un click** și vezi ce a mers (publicare + Statistici).

## Parcursul juratului

| Timp | Ce face | Ce înțelege |
|---|---|---|
| 0:00–0:15 | „Intră ca juriu” | Fără cont, fără setup |
| 0:15–0:45 | 4 carduri, câte unul pe fiecare punct de mai sus, fiecare cu „Încearcă” | Ce face aplicația, pe datele ei |
| 0:45–1:30 | Review: glisează 2–3 idei, deschide „De ce” și „3 idei tăiate” | Ideile vin din cifrele ei, criticul taie ce nu e al ei |
| 1:30–2:20 | Pe o idee aprobată: „Fă clipul” → Reîmprospătare cu clipurile potrivite deja alese → AI-ul arată ce a înțeles și propune 2–3 tăieturi | Nu filmează nimic nou: aplicația face clipul din arhiva ei |
| 2:20–2:40 | Editor: textul din idee e deja pus, încadrarea e centrată pe ea | Retușuri rapide, nu editare de la zero |
| 2:40–3:00 | Publică (simulat) → apare în Calendar; Statistici: ce a mers | Un click, apoi cifre cu sursă |

## Unelte: două, bine separate

**Copertă iese complet din aplicație** (nu ajută la restul fluxului).

### Reîmprospătare (AI, din arhiva ei)
1. **Alege sursa:** galeria cu etichete reale („Live Expirat: publicul cântă refrenul”, „Videoclip «5 minute»”), unul sau mai multe clipuri. Venind dintr-o idee, clipurile potrivite sunt deja selectate.
2. **AI-ul înțelege:** pentru fiecare clip avem fișa video, transcrierea cu timpi, energia sunetului și tăieturile de scenă. Claude alege momentele și spune de ce („0:42–0:51: publicul cântă refrenul, cel mai mult zgomot din sală”).
3. **Variante:** 2–3 clipuri verticale (hook în primele 2 secunde, 8–15 s, sau montaj din 2–3 momente). Sunet: originalul sau un fragment dintr-o piesă de-a ei (de pe „aproape:”), niciodată sunete trend care nu sunt ale ei.
4. **Alege una** → se atașează la postarea din plan sau rămâne în galerie.

### Editor (manual, retușuri)
Taie, recentrare (încadrare 9:16 centrată pe ea, sugerată automat), text (pre-completat din hook-ul ideii, cu poziție și stil). Dennis face cum arată; noi dăm endpoint-ul de sugestii (tăietură, încadrare, text).

## Ordinea de lucru (Luca)

1. Resetarea contului de juriu + smoke test după deploy.
2. Galeria: titluri și etichete din fișele video, thumbnail, fără rândurile YouTube eșuate.
3. Reîmprospătare v2: selecție multiplă, momente alese de AI cu motiv, variante, sunet din piesele ei.
4. Ideea aprobată → „Fă clipul” → atașare → caption → publicare simulată.
5. Editor: sugestii automate (încadrare, text din idee).
6. Scoatem Copertă; Unelte cu două intrări clare plus Biblioteca.
7. Cardurile de bun venit: câte unul pe fiecare punct, cu „Încearcă”.

## Ce face Dennis pe UI

Ecranele Reîmprospătare (pașii 1–4) și Editor, Unelte cu două intrări mari, cardurile de bun venit. Noi livrăm endpoint-urile și un UI minim care merge; el decide cum arată.

## Cum testăm

- **Smoke test** (script) după fiecare deploy: intră ca juriu, citește Home, profil, plan, statistici, galerie; nimic gol, nicio eroare.
- **Parcursul de 3 minute** în browser, pe mobil, pe live; apoi resetare.
- **Calitatea** (idei, momente alese, tăieturi): o judecă Luca, local întâi, pe copia de test.
- `pnpm verify` la fiecare push; costul din `agent_runs`.

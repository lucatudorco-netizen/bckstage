# 19 · Decizie: cine lucrează pe ce (13 dec, ~06:30, până la predare)

Înlocuiește deciziile din 12 dec. seara și din 13 dec. ~02:00.

| Cine | Lucrează pe | Fișiere |
|---|---|---|
| **Luca** | **Funcționalități.** Agenții AI și prompturile, pipeline-uri și job-uri, integrări, servicii și API, logica uneltelor (galerie, editor, clipuri scurte, copertă), datele lui Holy Molly pe live (contul juriului), migrații, deploy. | `packages/core/**`, `apps/api/**`, `apps/worker/**`, `infra/**` |
| **Dennis** | **Frontend și versiunea de Mac.** Cum arată și cum se folosesc ecranele: componente, stil, texte, stări. Plus o versiune de Mac a aplicației. | `apps/web/**`, proiectul pentru Mac |

## Ce înseamnă concret

- Când o funcționalitate are nevoie de UI, Luca face endpoint-ul sau un câmp opțional în contract și cel mai mic UI care merge, apoi îi spune lui Dennis. Dennis decide cum arată.
- Contractele (`packages/core/src/contracts/**`) se schimbă doar aditiv.
- Dennis nu schimbă agenții, serviciile sau baza de date fără să-i spună lui Luca.
- **Nu suprascriem munca celuilalt:** `git pull --rebase` înainte de fiecare push, fără force-push, fără revert sau reformatare pe fișierele celuilalt.
- Deploy-ul îl face Luca.

## Produsul pentru juriu

- Un singur artist, lucrat bine: **Holy Molly** (Global Records), din postările ei publice (TikTok `holymollyguacamolly`, Instagram `holymolly.guacamolly`, YouTube `@holymollymusic`).
- Juriul intră dintr-un tap: butonul „Intră ca juriu” (`POST /api/jury`, contul din `JURY_EMAIL`), apoi 4 carduri de bun venit și ideile de aprobat.
- Publicarea din contul juriului e simulată (conturile ei au id-uri `demo:jury:*`).
- Demo-ul ghidat vechi (`/demo`, 6teenmolly) și artiștii trap/pop/folk din ecranul de demo au fost scoși. Panoul Global Records nu e în lucru acum.
- Freeze pe live cu ~2 ore înainte de predare (10:05).

## Deploy

`ssh rambursuri-server 'cd /srv/backstage && ./infra/deploy.sh'` (vezi `infra/`).

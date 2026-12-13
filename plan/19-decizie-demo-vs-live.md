# 19 · Decizie: cine lucrează pe ce (13 dec, ~02:00, până la predare)

Înlocuiește decizia din 12 dec. seara (Dennis pe live, Luca doar pe demo).

| Cine | Lucrează pe | Fișiere |
|---|---|---|
| **Luca** | **Toate modificările în aplicație.** Agenții AI (planner, critic, analist, prompturi), ecranele aplicației, panoul de casă de discuri (Global Records), intrarea juriului, artiștii de test, backend, deploy. | tot repo-ul |
| **Dennis** | **Predarea.** Cum citesc proiectul trierea AI și juriul: README, PDF, descriere, prezentarea pentru juriu. | `README.md`, materialele de prezentare |

## Ce înseamnă concret

- Dennis nu modifică codul aplicației fără să-l anunțe pe Luca.
- Demo-ul ghidat de acum (`/demo`, replica cu datele lui 6teenmolly) iese. Aplicația live, cu 3–4 artiști Global Records pe date publice reale, devine demo-ul.
- Ordinea de lucru: un artist de test, îmbunătățim ideile și strategia de postări pe el (cu filtru uman), apoi ceilalți 2–3 artiști, apoi interfața, panoul label și intrarea juriului.
- Freeze pe live cu ~2 ore înainte de predare (10:05).

## Deploy

`ssh … 'cd /srv/backstage && ./infra/deploy.sh'` (vezi `infra/`).

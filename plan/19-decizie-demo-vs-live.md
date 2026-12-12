# 19 · Decizie: cine lucrează pe ce (12 dec, seara, până la predare)

**Începând de acum:**

| Cine | Lucrează pe | Fișiere |
|---|---|---|
| **Dennis** | **Versiunea live, singurul.** Bug-uri, UI, integrări, deploy pe bck.atlas-scales.ro. | tot repo-ul, mai puțin zona demo de mai jos |
| **Luca (Track A)** | **Doar varianta de demo** și pregătirea prezentării: demo mode-ul ghidat, scenariul, materialele. | `apps/web/app/demo/**`, `apps/web/components/demo/**`, `plan/17-demo-juriu.md`, `plan/18-guide-demo-mode.md` |

## Ce înseamnă concret

- **Dennis** e owner pe tot ce văd utilizatorii și jurații când folosesc aplicația: backend, ecranele aplicației, bug-uri, deploy. Nimeni altcineva nu mai face deploy fără să-l anunțe.
- **Track A** nu mai modifică ecranele aplicației, backend-ul sau integrările. Construiește demo mode-ul (`/demo`, vezi `plan/18-guide-demo-mode.md`) **doar în fișiere noi**. Unde demo-ul are nevoie de o schimbare mică într-un fișier existent (`?tour=1` în review și la publicare, login demo `POST /api/demo/molly`), **o cere lui Dennis** sau o face doar cu acordul lui.
- **Bug-urile găsite de Track A** în timpul repetițiilor se trimit lui Dennis (mesaj sau `plan/14-de-la-track-a.md`), nu se repară direct.

## Predare în acest moment

Ultimul val de reparații live pornit de Track A înainte de decizie (carduri cu swipe la review, tab-ul Tools, coperți, profil fără bucle, plan mai rapid cu modul rapid Claude, întrebări devreme, onboarding instant din cache, import automat al arhivei YouTube, sfatul zilei imediat după onboarding) se urcă pe `main` ca un singur commit, testat (typecheck + build), cu descrierea completă. De acolo îl preia Dennis: deploy și ce mai rămâne.

## Deploy

`ssh … 'cd /srv/backstage && ./infra/deploy.sh'` (vezi `infra/`). Dacă Dennis nu are încă acces SSH la serverul Atlas, îl primește de la Luca; până atunci deploy-ul îl face Luca **doar la cererea lui Dennis**.

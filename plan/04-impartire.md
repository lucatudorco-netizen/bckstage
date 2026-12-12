# 04 — Cine ce construiește

## Track-urile

| | **Track A — Interfață și produs** | **Track B — Date, agenți AI, integrări** |
|---|---|---|
| Cine | lucatudorco-netizen (propunere) | DennisNegoita (propunere) |
| Deține | tot `apps/web/**` (frontend pur, plus PWA și service worker). **Shell-ul aplicației (layout, tab bar, temă) îl preluăm noi** de la Dennis | `apps/api/**` (Hono, toate endpoint-urile), `apps/worker/**`, `packages/core/**` (în afară de `contracts/`, care e comun), `infra/**` |
| Livrează | Toate ecranele din `01-flow.md`, pe telefon, cu fixture-uri, apoi legate la API | API-ul, DB-ul, cei 3 agenți, job-urile, integrările (postare, date, imagini), ffmpeg, deploy-ul |

> Track-urile se pot inversa; contează doar ca fiecare să-și dețină folderele.

**`packages/core/src/contracts/`** e contractul comun. Orice schimbare se anunță celuilalt. Adăugările mici, cum ar fi un câmp nou opțional, se fac direct. Ce strică ceva existent se discută întâi.

> **Cum lucrăm în paralel fără să ne așteptăm: vezi `06-lucru-in-paralel.md`.** Pe scurt: P0 fixează contractele, pune stub-uri pentru toate endpoint-urile, scenariile `/dev` și un pipeline simulat. Fiecare construiește pe ele, iar Track B înlocuiește interiorul stub-urilor fără să schimbe forma.

## Fazele (țintă: gata în ~16-18h, restul e rezervă)

| Faza | Ore | Track A | Track B |
|---|---|---|---|
| **P0 — Fundația** | 0-1,5 | *Făcută de **Dennis** (a pornit-o deja), împinsă pe `main`. Track A face între timp schițele în Claude Design:* monorepo, Next + shadcn + shell-ul de telefon, schema Drizzle, contractele, fixture-urile celor 3 artiști demo + casa, seed, scheletul worker-ului, docker-compose, `.env.example` | (aceeași) |
| **P1 — Bucla principală** | 1,5-7 | A1 Landing + demo + auth UI · A2 Onboarding · A3 Home · A4 Calendar | B1 Auth + demo + API de bază · B2 Ingest (date) · B3 Agenții: persona · B4 Agenții: timeline + critic |
| **P2 — Timeline și Daily** | 7-12 | A5 Wizard + Generating + Review · A6 Post today (upload → descriere → aprobare → publicare) | B5 Reguli (termene, momente, ratări) + reminders + push · B6 Publicarea prin serviciul de postare |
| **P3 — Analytics, casa de discuri, Tools** | 12-16 | A7 Analytics + Profile · A8 Label admin · A9 Tools UI (doar coperta; video la final, D15) | B7 analytics.daily + radar + recomandări · B9 Generatorul de coperte |
| **P4 — Lustruire și demo** | 16-20 | PWA instalabil, animații, stări goale și de loading, mascota | Deploy pe Hetzner, date demo bogate, calitatea agenților pe cei 3 artiști |
| **P5 — Editorul video (D15)** | după ce restul merge | A9 partea video: shorts + editor | B8 ffmpeg: shorts + editor |
| **Rezervă** | 20-24 | Efecte AI (dacă e timp), bug-uri, pitch | |

### Puncte de sincronizare (5 minute fiecare)

1. **După P0:** amândoi rulați `pnpm dev` și vedeți aplicația cu datele demo.
2. **Ora ~7:** onboarding-ul și timeline-ul merg cap-coadă pe un artist demo, cu agenți reali.
3. **Ora ~12:** se poate publica o postare reală pe o platformă (cont de test).
4. **Ora ~16:** feature freeze. Doar bug-uri și lustruire.

## Workflow git

- Un singur repo, ramura `main`. Fiecare comite pe folderele lui, deci conflictele sunt rare.
- Înainte de push: `git pull --rebase && pnpm typecheck`. Faceți commit-uri mici și dese.
- Mesajele de commit au prefixul track-ului: `A: calendar month grid`, `B: persona agent`.
- Pentru ceva riscant: un branch scurt, apoi un PR fără review obligatoriu și merge în aceeași oră.
- `.env` nu intră niciodată în git. Cheile se trimit pe un canal privat, nu în repo și nu în chat-ul cu Claude.

## Cum lucrați cu subagenții Claude Code

Fiecare deschide Claude Code în repo, pe laptopul lui. Subagenții sunt definiți în `.claude/agents/`:

| Subagent | Pentru | Track |
|---|---|---|
| `frontend-builder` | Ecrane mobile-first după contract, cu fixture-uri | A |
| `backend-builder` | Route handlers, DB, servicii, job-uri | B |
| `ai-agents-engineer` | Prompturile și schemele celor 3 agenți, plus evaluarea pe artiștii demo | B |
| `integrations-engineer` | Postare, scraping/date, Chartmetric, YouTube, imagini, push | B |
| `video-tools-engineer` | ffmpeg: shorts, trim/crop/text | B |
| `reviewer` | Verificare read-only: contracte, sursele cifrelor, convenții | amândoi |

Prompt tipic:

> „Folosește subagentul `frontend-builder` pentru task-ul A3 din `plan/tasks/track-a.md`.”

Task-uri independente se pot da în paralel la doi subagenți, cât timp nu ating aceleași fișiere.

## Ce trebuie făcut de oameni (nu de Claude)

- [ ] Dennis acceptă invitația pe GitHub.
- [ ] DNS: `A` pentru `bck.atlas-scales.ro` → IP-ul serverului Hetzner Atlas Scales. Plus acces SSH pentru deploy și verificarea proxy-ului existent (nginx, Caddy sau Traefik).
- [ ] Cheile puse în `.env` pe fiecare laptop și pe server: Anthropic plus ce iese din research.
- [ ] Conturile la serviciile alese în `05-integrari.md`: postare, date, imagini.
- [ ] Conturi de test pe TikTok, IG și YouTube pentru publicarea reală din demo.
- [ ] Mascota (boxa): ipostazele generate în Higgsfield + numele.

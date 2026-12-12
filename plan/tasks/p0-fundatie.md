# P0 — Fundația (o face Claude în sesiunea de setup, înainte de A și B)

Scopul: amândoi pornesc de pe același schelet. `pnpm dev` arată aplicația pe telefon, cu datele demo.

## Livrabile

1. **Monorepo pnpm:** `apps/web`, `apps/worker`, `packages/core`. Scripturile din rădăcină: `dev`, `build`, `typecheck`, `lint`, `db:generate`, `db:migrate`, `db:seed`.
2. **`apps/web`:**
   - Next.js (App Router, TS strict), Tailwind, shadcn/ui inițializat;
   - fontul și tema (dark, accent de definit);
   - **shell-ul de telefon**: container `max-w-[480px] mx-auto` și tab bar jos (Home · Calendar · ＋ · Analytics · Profile);
   - pagini goale pentru toate rutele din `01-flow.md`;
   - `manifest.webmanifest` + iconițe placeholder.
3. **`packages/core`:**
   - schema Drizzle completă din `02-arhitectura.md` + prima migrație;
   - contractele Zod: API (`contracts/api.ts`) și agenți (`contracts/agents.ts`);
   - interfețele de integrare cu implementări `demo` (`05-integrari.md`);
   - `rules/` goale, cu semnături.
4. **Fixture-urile demo** (`packages/core/src/fixtures/`), fiecare cu ~30 de postări realiste (descrieri în vocea lui, metrici, date), metrici pe 30 de zile, o lansare, un obiectiv și o fișă de personaj „de aur”:
   - `trap`: artist underground. Snippet-uri din studio și clipuri live cu crew-ul, estetică întunecată, descrieri de 2-3 cuvinte, nu vorbește la cameră. Single nou peste 3 săptămâni.
   - `pop`: artistă pop. Clipuri curate, vorbește cu fanii, culise, versiuni acustice. Single lansat acum 10 zile, încă în creștere.
   - `folk`: artist folk/country. Chitară, povești, natură, concerte, descrieri lungi, publicul mai mult pe IG. Concert în Cluj peste 2 săptămâni.
   - `label`: casă de discuri cu 100 de locuri; cei 3 artiști plus 5 artiști „umbră” în roster, ca Breakout Radar să aibă ce arăta.
   - Toate cifrele au `source: "demo"`.
5. **Seed:** `pnpm db:seed` încarcă fixture-urile în Postgres. Datele sunt relative la ziua de azi: există mereu o postare „azi”, iar lansarea e peste 3 săptămâni.
6. **Toate endpoint-urile ca stub-uri.** Fiecare rută din `02-arhitectura.md` există și răspunde cu forma din contract, cu date din DB sau seed. Logica stă în `services/`, ca Track B să o poată înlocui fără să schimbe ruta.
7. **Scenariile de dezvoltare** din `06-lucru-in-paralel.md`:
   - endpoint-ul `POST /api/dev/scenario/:id` (doar în dev și demo) resetează artistul demo în starea respectivă;
   - pagina `/dev` are câte un buton pentru fiecare scenariu.
8. **Pipeline-ul simulat** în `apps/worker`. Handler-ele stub pentru `persona.build`, `timeline.generate`, `caption.generate`, `video.edit`, `post.publish` și `cover.generate` trec prin aceleași stări și pași de progres ca cele reale, cu întârzieri de câteva secunde și output din fixture. `timeline.generate` se oprește o dată în `needs_input`, cu o întrebare.
9. **Kit-ul de componente comune:** `SourceBadge`, `StatCard`, `PostCard`, `PersonaSheetView`, `BottomAction`, `JobProgress`, `AppShell` cu tab bar.
10. **`infra/`:** `docker-compose.yml` (postgres, web, worker, caddy), `Caddyfile`, Dockerfile-uri, `deploy.sh`.
11. `.env.example`, `.gitignore`, `CLAUDE.md`, README cu pașii de setup.

## Gata când

- `pnpm typecheck` trece.
- `pnpm dev` pornește web-ul pe :3000 și worker-ul fără erori.
- Rutele se deschid în shell-ul de telefon.
- `pnpm db:seed` populează DB-ul cu cei 3 artiști și casa de discuri.
- Fiecare scenariu din `/dev` deschide ecranul potrivit, cu date.
- Pe scenariul `onboarded`, un timeline nou trece prin pipeline-ul simulat: generating → pop-up cu întrebare → review → calendar. Fără nicio cheie API.

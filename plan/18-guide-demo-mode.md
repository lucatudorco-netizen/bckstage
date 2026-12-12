# 18 · Guide: Demo mode for the jury

Brief for a new Claude Code session. Read `CLAUDE.md`, then this file, then `plan/17-demo-juriu.md` (the pitch).

## Context (read this first)

- Backstage is live at https://bck.atlas-scales.ro (repo `/Users/AtlasSL/bckstage`, branch `main`).
- **Another session is changing the app right now, in the same folder.** It runs two agents (backend and frontend) with uncommitted edits all over `apps/web`, `packages/core` and `apps/api`. Rules for you:
  - **Create only NEW files**, under `apps/web/app/demo/**` and `apps/web/components/demo/**`, plus the backend pieces listed below, each in a new file.
  - Touch an existing file only where this guide says so, with the smallest possible change.
  - **Don't commit, push or deploy** until the user says the other session has finished. Then run `git pull --rebase`, `pnpm typecheck`, commit (`A: demo mode …`), push, and tell the user; the other session deploys.
- In every shell: `export PATH=/private/tmp/claude-502/s/889284296449/scratchpad/bin:/opt/homebrew/bin:$PATH`. The local app runs via `pnpm dev` (web :3000, api :4000, worker). Don't start or stop it.
- Never print anything from `.env`.

## Goal

A **guided demo mode** for a 3-minute pitch. The presenter talks; the app moves through its main features on its own, **one step per click**. It runs the real app with the real data of the artist 6teenmolly (permission given), not a video or slides. There's no loading on stage: everything that takes time is prepared in advance or replayed.

It runs on the Mac, in the browser, inside an iPhone-sized frame, projected. After the pitch, the jurors get the real app on a phone.

## How it works

- Route **`/demo`**, available only when `DEMO_MODE` is on (same rule as `/dev`).
- A start screen with a single button: **„Pornește demo”**.
- Above the app, a phone frame (390×844, centered, black background) with the app inside it: an `iframe` pointed at the real routes, same origin, so the session cookie works. The iframe approach keeps the demo controls outside the app.
- **The presenter moves on:** `→` / `Space` / a click on „Înainte”. `←` goes back one step. `P` pauses. `Esc` exits. There is **no fixed timer**; each step plays its own short animation and then waits.
- A thin bar under the frame: `4 / 9 · Planul` + „Înapoi” / „Înainte”. Optionally one caption line per step, under the frame, not over the app.
- Every step **pre-loads the next one** (a hidden iframe or a prefetch), so the switch is instant.

## Language and tone (user's requirement)

- **Everything the demo adds** (start screen, bar, captions) is in **Romanian**, short, plain, no adjectives and no marketing. Example: „Conectăm conturile artistului.”, not „Conectăm fără efort toate platformele preferate”.
- At most one line per step. If a caption doesn't add information, leave it out.
- The app screens themselves stay as they are, so jurors see the real UI. **Open question for the user:** do the app screens also need to be in Romanian? If yes, it's a separate task that touches every page, so don't start it without an explicit answer.

## The steps (fixed order)

Each step: **the route it shows · what moves on its own · the caption (RO)**.

1. **Welcome** · `/` · nothing moves · „Backstage: managerul de marketing al artistului.”
2. **Conturi** · onboarding on a fresh account · the handle fields fill in one by one, as if typed (TikTok and Instagram `6teenmolly`, YouTube `@6teenmolly-p1r`, Spotify link `https://open.spotify.com/artist/2dHEKBDFRQCRi5QZZLaPTD`), then Continue · „Conectăm conturile publice ale artistului.”
3. **Analiza** · `/onboarding/analyzing` · the real steps tick by; it's instant because the backend reuses the analysis made earlier today for the same handles · „Citim postările și cifrele lui.”
4. **Profilul** · rider (`/onboarding/profile`) · slow auto-scroll: voice, what they post, best posts, missing data · „Profilul e scris din datele lui. Fiecare cifră are sursă și dată.”
5. **Plan nou** · `/timeline/new` · the wizard fills itself in (album campaign, "Pretty Boy Music", date) → the question sheet appears → an answer is chosen automatically · „Cerem un plan pentru album. Managerul pune o întrebare.”
6. **Generare** · `/timeline/<id>/generating` · **replay** of a plan already generated: the steps tick about 1 s each, then go to review. A small label: „Reluare. Live durează ~1 minut.” · „Ideile pornesc din postările lui.”
7. **Review** · `/timeline/<id>/review` (swipe cards) · auto-swipe: accept, accept, reject with a reason, then open „Ideas your manager cut” · „O idee pe ecran. Criticul taie ce nu face artistul.”
8. **Postarea de azi** · `/post/<id>` · a post with media already attached and a caption written; Publish is "pressed" and a status that has already been published, with its link, is shown · „Artistul aprobă. Publicarea e un click.”
9. **Tools și cifre** · `/analytics` (Best songs, Spotify covers), then the Tools tab (cover made, clips from their videos) · „Piesele lui de pe Spotify. Coperți și clipuri din videoclipurile pe care le are.”
10. *(optional)* **Casa de discuri** · `/label` · „Casa de discuri vede tot roster-ul.”

## Data and accounts

- **Steps 2–4 (a fresh account):** when you press „Pornește demo”, create a new account (`demo-<timestamp>@example.com`, random password, via the same sign-up the app uses), then the iframe runs the real onboarding. The backend's instant onboarding (cache by handles, being built in the other session) makes the analysis about 5 s. If it isn't in place yet when you test, the step shows the steps ticking with a short wait. Don't fake it.
- **Steps 5–9 (the main account, prepared):** log into 6teenmolly's main account. The credentials are in the root `.env`, as `MOLLY_DEMO_EMAIL` / `MOLLY_DEMO_PASSWORD` (locally and on the server). Add a **new demo login** for it on the backend, so nothing is typed in the browser:
  - `POST /api/demo/molly`: only when `DEMO_MODE` is on; reads the two env vars on the server and signs in exactly like `/api/demo/:persona`. Put it in a new route file, or add `molly` to the demo route with the smallest change. In the contract, extend `DemoPersona` additively.
  - If the env vars are missing, return 404 with a clear message.
- **The data has to exist beforehand on the main account.** Write a small **„Pregătire demo” checklist screen** at `/demo/check`. It reads the API as the main account and shows ✓ / ✗ for:
  - onboarding done;
  - a timeline in review status with at least 4 undecided posts (for step 7);
  - a post with media and a caption (step 8);
  - an already-published post with a link (step 8);
  - at least 1 cover (step 9);
  - at least 1 refresh clip (step 9);
  - Best songs with covers (step 9).

  Each ✗ gets a one-line hint on how to fix it in the app. **The demo can't create any of this on its own**, except the fresh account for steps 2–4.

## Behaviour without side effects

- **Step 7 (review):** auto-swipes in the demo send **no** decisions to the API, so the plan stays undecided for the next run. Add a `?tour=1` query param that the review screen reads. It's the only existing file you change on the frontend (`components/plan/useReviewDecisions.ts` or the review page: one condition). Coordinate with the user: that file is being changed in the other session right now. Make the change after it has finished.
- **Step 8 (publish):** don't publish again on every run. With `?tour=1`, the Publish button shows the existing published status instead of calling the API. Same rule: a minimal change, after the other session.
- **Step 6 (replay):** a new demo-only component that draws the generating screen with the real steps of the existing timeline's job (GET `/api/jobs/<jobId>`), ticking them 1 s apart. Don't touch the real generating screen.

## Implementation (suggestion)

- `apps/web/app/demo/page.tsx` (start), `apps/web/app/demo/check/page.tsx` (checklist), `apps/web/components/demo/{DemoPlayer,PhoneFrame,steps}.tsx`.
- `steps.ts` holds the step list: `{ id, title, caption, route(ctx), run(frame, ctx): Promise<void> }`. `run` drives the iframe's DOM (same origin): `frame.contentDocument`, filling fields with real input events, clicks by text or `aria-label`, scroll. Make the selectors tolerant (find by visible text), because the other session is changing the screens.
- If a step's `run` fails, the demo doesn't crash: it shows the screen as it is and lets the presenter move on.
- Black and white design (tokens in `apps/web/app/globals.css`), SF Pro, no colours or decoration.

## Done when

- [ ] `/demo` → „Pornește demo” → 9 steps, each instant, each moving on a click; `←`, `P` and `Esc` work.
- [ ] Two full runs in a row work without resetting anything (nothing gets used up in the data).
- [ ] `/demo/check` shows all ✓ on the main account (prod).
- [ ] Everything the demo adds is in Romanian and short.
- [ ] Production build: `cd apps/web && NEXT_DIST_DIR=.next-prod pnpm exec next build`; `pnpm typecheck`.
- [ ] Screenshots of every step at 1440×900 (frame centered), checked with Read.
- [ ] Commit only after the user confirms the other session has finished; then tell them what's left to deploy.

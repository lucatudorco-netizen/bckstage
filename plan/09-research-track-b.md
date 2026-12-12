# 09 — Research Track B: integrări și stack-ul tehnic

Research făcut pe 2026-12-12, din documentația oficială. Ce n-am putut confirma e marcat **neverificat**. Completează `05-integrari.md` (alegerile rămân aceleași) și `08-api-brief-dennis.md` (arhitectura cu `apps/api`).

## Pe scurt: ce se schimbă față de plan

1. **TikTok prin Zernio postează public.** Riscul nr. 1 din `05-integrari.md` dispare. Singura variantă nepublică e draft-ul în inbox-ul artistului.
2. **ScrapeCreators nu mai are lista de sunete populare** (probabil scoasă, **neverificat**). Trendurile le calculăm din snapshot-urile noastre zilnice + `get-trending-feed`.
3. **Versiuni noi, cu schimbări care strică:** Hono 5 (ESM-only), pg-boss 12, web-push 4. Toate cer **Node 22.12+**. Fixăm Node 22.12+ (sau 24) peste tot: local, Dockerfile, CI.
4. **Upload-urile mari** au trei capcane: `parseBody()` din Hono ține tot fișierul în memorie, Next dev proxy are timeout de 30 s, iar Node închide request-urile după 300 s.
5. **Login-ul demo** se face cu un endpoint mic al nostru în Better Auth, nu cu plugin-ul anonymous.

## 1. Zernio (conectare, publicare, statistici)

Docs: `docs.zernio.com` (orice pagină + `.md` = Markdown). **API v2** (`https://api.zernio.com/v2`) e cel recomandat; v1 primește doar fix-uri până în martie 2027. SDK: `@zernio/node` (citește `ZERNIO_API_KEY`). Auth: `Authorization: Bearer sk_...`.

**Conectarea**

- Un profil Zernio per artist: `POST /v1/profiles {name, externalId}` → `profile._id`. Gratuite, nelimitate. Îl salvăm pe artist (`externalId` = id-ul nostru).
- `GET /v1/connect/{platform}?profileId=&redirect_url=` → `{authUrl, state}`. Trimitem browserul la `authUrl`.
- Întoarcerea pe `redirect_url` aduce `connected, profileId, accountId, username` (sau `error, platform`).
- Conturile: `GET /v1/accounts?profileId=` → `accounts[]` cu `_id, platform, username, isActive`.

**Publicarea**

- Upload: `POST /v1/media/presign {filename, contentType, size}` → `{uploadUrl, publicUrl}`; `PUT` fișierul pe `uploadUrl`. Max 5 GB. (v2: `POST /media/uploads` + `/complete`.)
- Postarea: v2 `POST /posts` cu header `idempotency-key`, body `{content, mediaItems:[{type:"video", url}], platforms:[{platform, accountId, platformOptions}], publishNow}` → `202` + job.
- Limite: TikTok 3 s–10 min, 4 GB, max 15 video/zi/cont; IG Reels 300 MB; YouTube devine Short automat dacă e vertical și ≤ 3 min. Max 25 postări/oră/cont.
- **TikTok:** `privacyLevel` trebuie luat din `GET /v1/accounts/{id}/tiktok/creator-info?mediaType=video`. Obligatorii: `contentPreviewConfirmed`, `expressConsentGiven` (le bifează artistul în UI). `draft: true` = în inbox, max 5/24h.
- Statusul per platformă: `pending | processing | uploading | published | failed | cancelled`, plus `platformPostUrl` și `error` → le copiem în `publish_jobs`.
- Webhooks: `post.published`, `post.failed`, `post.partial`, `account.connected`, `analytics.synced`. Semnătura: `X-Zernio-Signature` = HMAC-SHA256 hex pe body-ul brut.

**Statisticile**

- `GET /v1/analytics?profileId&fromDate&source=all` dă views, likes, comments, shares, saves per postare, **inclusiv postările făcute în afara Zernio** (`isExternal`). Sync ~90 min.
- Followerii: `GET /v1/accounts/follower-stats` (zilnic, până la 1 an). Se actualizează o dată pe zi.
- TikTok e marcat „Limited”: unele cifre vin după 24–48h. **Neverificat:** dacă istoricul de followeri merge înainte de momentul conectării.

**Preț și limite:** 2 conturi gratis, apoi 6 $/lună (conturile 3–10). Analytics inclus. Fără card, contul 3 dă `402`. Rate limit 60 req/min până la 2 conturi.

> ⚠️ **De testat primul, cu cheia reală:** pagina de rate limits spune că workspace-urile fără billing primesc `402 workspace_billing_required` la scrieri. Nu e clar dacă asta blochează și postarea pe cele 2 conturi gratuite (**neverificat**).

## 2. ScrapeCreators (artiști neconectați, onboarding rapid)

Base `https://api.scrapecreators.com`, header `x-api-key`. ~3 s per cerere, fără rate limit practic.

| Ce | Endpoint | Note |
|---|---|---|
| TikTok, postările unui profil | `GET /v3/tiktok/profile/videos?handle=&sort_by=latest` | `aweme_list[]`: `create_time`, `statistics.play_count/digg_count/comment_count/share_count`. Paginare `max_cursor`. Pot lipsi postări |
| Instagram, postări | `GET /v2/instagram/user/posts?handle=` | likes, comments, plays, `created_at`. Paginare `next_max_id` |
| Instagram, reels | `GET /v1/instagram/user/reels?handle=` | fără caption |
| Trenduri | `GET /v1/tiktok/get-trending-feed?region=`, `/v1/instagram/reels/trending` | Lista de sunete / hashtag-uri populare **probabil nu mai există** |

Preț: 100 credite gratis + până la 1.200 bonus din dashboard; 47 $ = 25k credite. 1 credit per pagină (și paginile goale). Câte postări vin pe pagină: **neverificat** (de obicei ~30 TikTok, ~12 IG).

## 3. Apify (job-uri zilnice, Spotify)

- `clockworks/tiktok-scraper`: 3,70 $ / 1k rezultate pe Free (~0,11 $ pentru 30 de postări). `apify/instagram-scraper`: 2,70 $ / 1k.
- Apel sincron: `POST https://api.apify.com/v2/acts/{actor}/run-sync-get-dataset-items`, max 300 s (altfel 408). Auth `Bearer`. Bun pentru cron, **nu** pentru ecranul unde așteaptă artistul.
- **Spotify monthly listeners:** `automation-lab/spotify-scraper`, ~3 $ / 1k artiști, input `urls[]` cu `open.spotify.com/artist/...`. Poate cădea oricând → introducerea manuală rămâne.
- Free plan: 5 $/lună, nu se reportează.

## 4. Coperte: Higgsfield, cu fal.ai ca rezervă

**Higgsfield** (`https://api.higgsfield.ai`, header `Authorization: Key {ID}:{SECRET}`):

- Async: `POST /{model-path}` (ex. `/higgsfield-ai/soul/v2/standard` cu `{prompt}`) → `request_id` → poll `GET /requests/{id}/status` → la `completed`, `images[].url`. Webhook opțional (`hf_webhook`).
- **Estimare de preț:** `POST /estimate/{model-path}` cu același body → `{usd}`. O apelăm înainte de generare.
- Prețuri: Soul 2 de la 0,003 $, Ideogram 4.0 0,03 $, Recraft 4.1 0,035 $. `failed`/`nsfw` nu se taxează.
- **Fișierele se șterg după 7 zile** → le descărcăm în `uploads` imediat.
- Top-up minim: **neverificat**.

**fal.ai:** `@fal-ai/client`, `FAL_KEY`. `fal.subscribe("fal-ai/flux/schnell", { input: { prompt } })`. ~0,003 $ / imagine.

## 5. Spotify Web API

Confirmat: aplicațiile noi (create după 11 feb. 2026) nu mai primesc `followers`, `popularity` sau top tracks, iar contul proprietar trebuie să fie Premium. Folosim Spotify doar pentru identitate (D3).

## 6. Stack-ul `apps/api` + `apps/worker`

**Versiuni (2026-12-12):** hono 5.0.1, @hono/node-server 2.1.11, @hono/zod-validator 0.9.1, better-auth 1.7.30 (+ `@better-auth/drizzle-adapter`), pg-boss 12.41, web-push 4.0.0, zod 4, drizzle-orm 0.45, next 16.5.

- **Hono 5** (lansat pe 8 dec.) e ESM-only: `"type": "module"`, `moduleResolution: "bundler"` sau `nodenext`.

### Better Auth în Hono

- Montat: `app.on(["GET","POST"], "/api/auth/*", c => auth.handler(c.req.raw))`, înaintea oricărei rute catch-all.
- Adapter: `drizzleAdapter(db, { provider: "pg", schema })` din `@better-auth/drizzle-adapter`. Tabelele: `pnpm dlx auth@latest generate`, apoi drizzle-kit.
- **`baseURL` = originea pe care o vede browserul:** `http://localhost:3000` în dev, `https://bck.atlas-scales.ro` în prod. **Niciodată `:4000`.** Atunci `trustedOrigins` poate rămâne gol și nu avem nevoie de CORS. Link-urile magic link se construiesc din `baseURL`.
- Cookie-urile trec prin proxy-ul din Next fără modificări. În producție sunt `Secure`: un build de prod servit pe http nu ține login-ul.
- **Casa de discuri:** plugin-ul organization are `membershipLimit` (număr sau funcție async) → locurile fiecărei case, din DB. Roluri `owner | admin | member`. Invitațiile cer callback-ul `sendInvitationEmail`.
- **Sesiunea demo:** plugin-ul anonymous creează mereu un user nou, deci nu merge. Facem un endpoint mic, activ doar cu un flag din env: `internalAdapter.createSession(userId)` + `setSessionCookie` din `better-auth/cookies`, pentru userii din seed.
- Middleware: `auth.api.getSession({ headers: c.req.raw.headers })` → `c.set("user", ...)`.

### Validare

- `zValidator("json", Schema, hook)` + `c.req.valid("json")`. Fără `Content-Type: application/json`, validatorul vede `{}`.
- **Nu folosim `hono/client` (RPC):** contractele Zod sunt deja sursa de tipuri, iar RPC-ul ar fi a doua.

### pg-boss 12 (job-urile)

- **Fiecare coadă trebuie creată înainte:** `createQueue(name)` la fiecare pornire (e idempotent). Altfel `send`/`schedule` dau eroare.
- `work(name, { batchSize: 1 }, async ([job]) => ...)`: handler-ul primește mereu un **array**.
- Cron cu fus orar:
  ```ts
  await boss.schedule("analytics.daily", "0 6 * * *", null, { tz: "Europe/Bucharest" });
  await boss.schedule("reminders.tick", "*/15 * * * *", null, { tz: "Europe/Bucharest" });
  ```
- pg-boss nu are câmp de progres → tabelul nostru `jobs` (steps + progress), actualizat din handler și citit de `GET /api/jobs/:id`. E pattern-ul obișnuit.

### Web Push

- **web-push 4.0.0** (nov. 2026) e ESM-only, cu named exports (`import { sendNotification, setVapidDetails } from "web-push"`) și **fără tipuri**. Fie scriem un `.d.ts` mic, fie fixăm `web-push@3.6.7`.
- Cheile VAPID: `npx web-push generate-vapid-keys --json` → `.env`. La 404/410 ștergem abonamentul.
- **iOS:** 16.4+, aplicația adăugată pe Home Screen, manifest `display: standalone`, permisiunea cerută direct dintr-un tap. Fiecare push trebuie să afișeze o notificare.
- Payload: max **4 KB**. Trimitem doar `{id, title, body, url}`; restul îl citește aplicația.

### Upload video de până la 500 MB

- **Nu folosim `c.req.parseBody()`**: ține tot fișierul în memorie.
- Cel mai simplu: `PUT /api/media` cu fișierul brut, scris direct pe disc:
  ```ts
  await pipeline(Readable.fromWeb(c.req.raw.body!), createWriteStream(path));
  ```
  Metadatele vin în query sau headere. (Varianta multipart: busboy pe `c.env.incoming`.)
- `bodyLimit({ maxSize: 500 * 1024 ** 2 })`.
- Node închide request-urile după 300 s: `serve({ fetch, port, serverOptions: { requestTimeout: 0 } })`.
- **Next dev proxy:** timeout de 30 s → `experimental: { proxyTimeout: 30 * 60_000 }` în `next.config`. **Fără `proxy.ts` (fostul middleware) pe `/api`**: acolo Next taie body-ul la 10 MB fără eroare. *(Fișierul e al lui Track A: îi spunem lui Luca.)*
- **Proxy-ul din producție:** dacă e nginx, `client_max_body_size 500m` și `proxy_request_buffering off`.

## Ce trebuie testat devreme, cu cheile reale

1. Zernio: o postare reală cu contul gratuit, fără card (ca să vedem dacă apare `402`).
2. Zernio: o postare pe TikTok, verificăm că iese publică.
3. ScrapeCreators: câte postări vin pe o pagină și dacă endpoint-ul de sunete populare chiar a dispărut.
4. Higgsfield: top-up-ul minim și path-ul exact pentru modelul ales.
5. Upload de 300 MB+ prin `localhost:3000/api/media`, ca să prindem limitele de proxy.

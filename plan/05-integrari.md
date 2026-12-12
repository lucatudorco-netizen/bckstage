# 05 — Integrări externe

Research făcut pe 2026-12-12. Toate prețurile sunt verificate pe paginile oficiale în ziua aceea. Ce n-am putut confirma e marcat **neverificat**.

## Regula de arhitectură

Fiecare integrare are o interfață în `packages/core/src/integrations/` și **o implementare `demo`** care citește din fixture-uri. Aplicația merge cap-coadă fără nicio cheie, iar cheile reale doar schimbă implementarea (din `.env`).

```ts
interface PostingProvider   { connectUrl(artist, platform, redirect): Promise<string>; publish(post, media, platforms): Promise<PublishResult[]>; accountStats(artist): Promise<Metric[]>; postStats(artist): Promise<PostMetric[]> }
interface SocialDataSource  { profilePosts(platform, handle, limit): Promise<Post[]>; popularSounds(): Promise<Trend[]>; hashtagTrends(): Promise<Trend[]> }
interface MusicDataSource   { artistStats(spotifyArtistId): Promise<Metric[]> }
interface ImageGenerator    { generate(prompt, n): Promise<string[]> }
```

## Ce alegem

| Nevoie | Alegere | Cost pentru hackathon | Backup |
|---|---|---|---|
| **Conectarea conturilor + postare + statistici** | **Zernio** (fostul Late / getlate.dev) | Gratis pentru 2 conturi conectate, apoi 6 $ per cont (#3–10), facturat zilnic | Upload-Post Basic, 24 $/lună |
| Postările publice ale unui artist neconectat (onboarding rapid) | **ScrapeCreators** | 100 de credite gratis; pachetul de 25k cereri e 47 $ | Apify |
| Job-uri zilnice, hashtag-uri în trend | **Apify** (clockworks/tiktok-scraper, apify/instagram-scraper, tiktok-trends) | 5 $ credit gratuit pe lună | ScrapeCreators |
| Sunete populare pe TikTok | ScrapeCreators `/v1/tiktok/songs/popular` | inclus în credite | — |
| Ascultători lunari Spotify | Un actor Apify de monthly listeners | ~0,60–5 $ la 1k artiști | Introducere manuală + demo |
| YouTube | **YouTube Data API v3**, doar cu cheie API | Gratis (10k unități/zi; `channels.list` și `videos.list` costă 1 unitate) | — |
| Coperte de album | **Higgsfield API** (cheie de pe open.higgsfield.ai, REST async) | Minimum 5 $ top-up; imagini de la ~0,003 $ | fal.ai FLUX schnell |
| Chartmetric | **Nu** acum | 350 $/lună, sau 0,01 $/cerere cu 500 de cereri de probă | — |

**Total nou estimat pentru 24h + demo: ~5–15 $.** Cel mai rău caz e ~50 $.

## De ce Zernio

- Pagina de conectare găzduită (`GET /v1/connect/{platform}?profileId&redirect_url`) folosește aplicațiile Zernio deja aprobate de Meta și TikTok, deci **nu așteptăm review**. Pagina asta devine pasul „Connect accounts” din onboarding.
- Postează video pe TikTok, IG Reels, YouTube Shorts și Facebook.
- **Dă statistici și pentru postările care n-au fost făcute prin Zernio**: views, likes, comments și shares per postare, plus followerii pe zi. Pentru artiștii conectați, asta înlocuiește scraping-ul. Datele se sincronizează cam la 90 de minute.
- Profiluri nelimitate. Pentru 100 de locuri ale unei case de discuri iese ~318 $/lună, deci modelul de business stă în picioare.
- REST, webhooks, SDK de Node.

**Login-ul în Backstage rămâne al nostru** (Better Auth: email sau magic link). Zernio e doar legarea conturilor, iar noi salvăm `profileId` per artist. Paginile de conectare nu se pot pune în iframe: le deschidem cu redirect și ne întoarcem pe `redirect_url`.

## Cum circulă datele

```
Artist conectat (Zernio)   → postările + statisticile prin Zernio      (source: posting_provider)
Artist neconectat / demo   → ScrapeCreators după handle               (source: tiktok_scrape / instagram_scrape)
Capturi urcate             → Claude citește cifrele din imagine        (source: screenshot)
Spotify                    → actor Apify / manual                      (source: spotify_scrape / manual)
YouTube                    → Data API                                  (source: youtube_api)
Trenduri / breakouts       → Apify hashtags + ScrapeCreators sounds + calculul nostru din snapshot-uri zilnice
Fixture-uri                → demo                                      (source: demo, badge „Simulated”)
```

**„Artiști care explodează”:** listele de cântece și creatori din TikTok Creative Center sunt oprite (confirmat de mai multe surse, noiembrie 2026). Calculăm noi: creșterea sunetelor și a artiștilor între snapshot-urile zilnice. Pentru demo folosim snapshot-uri pregătite, marcate ca atare.

## Riscuri de testat devreme (ora 0-3)

1. **TikTok prin furnizor:** e posibil ca postările să iasă doar private până la un audit (**neverificat**). Facem o postare reală de test în prima fază B6. Dacă iese privată, la demo arătăm IG și YouTube publice, iar TikTok ca draft.
2. **Latența Apify** (**neverificată**, minute). Nu o punem în fluxul în care artistul așteaptă; acolo folosim ScrapeCreators (~3 s per cerere).
3. **Spotify Web API:** din februarie 2026 nu mai dă followeri, popularitate sau top tracks pentru aplicațiile noi. Îl folosim doar ca identitate (D3).
4. **Scraping-ul** poate încălca termenii platformelor. E ok pentru demo, dar e risc legal pentru produs. Pe termen lung trecem pe datele de la furnizorul de postare și pe API-uri oficiale.
5. Prețurile per model la Higgsfield n-au fost confirmate. API-ul are un endpoint de estimare: îl apelăm înainte.

## Conturi de făcut (de oameni)

- [ ] **Zernio:** cont gratuit + cheie API (2 conturi gratis; card pentru al treilea).
- [ ] **ScrapeCreators:** cont gratuit (100 de credite). Cumpărăm pachetul de 47 $ doar dacă rămânem fără credite.
- [ ] **Apify:** cont gratuit (5 $ pe lună).
- [ ] **Google Cloud:** proiect + cheie pentru YouTube Data API v3.
- [ ] **Higgsfield:** cheie de pe open.higgsfield.ai + 5 $ top-up.
- [ ] Conturile de test TikTok, IG (profesional) și YouTube, conectate prin Zernio.

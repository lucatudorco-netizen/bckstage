# 14 — De la Track A pentru Track B (Dennis)

UI-ul e construit pe toate rutele (prima versiune funcțională, pe datele demo). Mai jos e ce am găsit pe backend cât am lucrat. Ordinea de mai jos e și prioritatea.

## Bug-uri

> **Actualizare după commit-urile tale din 12 dec.** #1 e rezolvat: worker-ul procesează job-urile, iar un plan a ajuns singur la `needs_input` și a apărut întrebarea în UI. #3 pare rezolvat: un upload de 2,2 MB merge prin proxy. Restul n-a fost reverificat.

1. ~~**Worker-ul nu are cozi**~~ (rezolvat) (`[worker] Backstage worker started (no queues yet)`). Toate job-urile rămân `queued`: `persona.build`, `timeline.generate`, `caption.generate`, `video.edit`, `post.publish`, `cover.generate`. UI-ul afișează deja pașii reali și citește `result.mediaIds` / `result.mediaId` / `timelineId`. Cât timp lipsește worker-ul, planul, descrierea, editarea video, copertele și publicarea nu ajung niciodată la „gata”.
2. **`POST /api/media` dărâmă API-ul.** Un fișier cu tip greșit aruncă `ServiceError` din handler-ul busboy (`apps/api/src/routes/media.ts:30`, `prepareUpload`). Eroarea nu e prinsă, deci se oprește tot procesul Node. Trebuie prinsă și întors 400.
3. ~~**Upload-urile de peste ~2 MB eșuează.**~~ (pare rezolvat; de testat cu 100+ MB) Un fișier de 2,4 MB a dat 500 prin proxy-ul Next și a rămas agățat direct pe :4000. Fișierele de 100–170 KB merg. Videoclipurile muzicale reale au zeci sau sute de MB (ținta e 500 MB).
4. **`POST /api/tools/cover` cu un `releaseId` care nu e UUID dă 500** (eroare Postgres `22P02`). Trebuie validat UUID-ul și întors 400.
5. **Posibil race la login-ul demo:** câteva `POST /api/demo/:persona` în paralel au dărâmat API-ul o dată. De verificat.
6. **Un cont nou creat prin signup nu are rând în `artists`.** Onboarding-ul arată „This account doesn't have an artist profile yet” (B1).
7. **Fixture:** la artista pop, „Neon streams” are `delta7d: 4.39`, deci UI-ul afișează +440%, iar eticheta zice +18%.
8. **Calendarul din vederea casei de discuri** (`/api/label/artists/:id`) merge înapoi doar 14 zile, dar banda de consistență are nevoie de 30.

## Câmpuri și endpoint-uri cerute (toate opționale sau noi, nimic nu strică)

| Ce | Unde e folosit | Propunere |
|---|---|---|
| Lista de lansări | Tools → coperte (acum id-urile sunt extrase fragil din `dataRefs` de pe Home) | `GET /api/releases` → `{ id, title, releaseDate, coverMediaId? }[]`, sau `Profile.releases` |
| Setarea copertei pe o lansare | Coperte → „Use this cover” | `POST /api/releases/:id/cover { mediaId }` |
| Prompt la coperte | Coperte → „Anything specific?” | `CoverRequest.prompt?: string` |
| Platformele pe elementele de calendar | Calendar, casa de discuri (azi se face câte o cerere în plus pentru fiecare postare) | `CalendarItem.platforms?: PublishPlatform[]` |
| Undo la decizie | Review (azi decizia se trimite după 5 s, ca să existe undo) | `POST /api/planned-posts/:id/decision { decision: "undo" }` |
| Id-ul job-ului de publicare pe postare | Postarea de azi (pașii reapar după reload) | `PlannedPost.publishJobId?: string` |
| Data persona-ului | Rider (cifrele au nevoie de dată) | `Profile.generatedAt?: IsoDateTime` |
| Detaliile postărilor de top | Rider → „What worked” | în `topPosts`: `views`, `url`, `source`, `capturedAt` |
| Căutarea invitației după token | `/invite/[token]` (numele casei de discuri) | `GET /api/invites/:token` → `{ labelName, status }` |
| Formatul pe „what worked” | Analytics | `whatWorked[].format?: string` |
| Perioada consistenței | Analytics („Planned vs posted” n-are perioadă) | `consistency.period?: { from, to }` |
| Sursa și data pe Breakout Radar | Casa de discuri | `radar[].metric: Metric` (cu `source`, `capturedAt`) + `label` |
| Mesaj neutru pentru date lipsă | Vederea casei de discuri (`missingMessage` e scris pentru artist: „your…”) | `missingCode?` sau un `missingMessage` neutru |

## Ce rezolvăm noi (Track A), ca să știi

- Logout-ul apelează direct `POST /api/auth/sign-out` (nu există în `api-client`); îl mutăm acolo.
- Hook-urile de onboarding (salvarea conturilor, pornirea analizei, salvarea răspunsurilor) stau în `components/onboarding/hooks.ts`; le mutăm în `lib/queries.ts`.
- Progresul la upload (procente) îl facem cu XHR în client.
- Service worker + abonarea la push: pe partea noastră, după ce pui cheile VAPID.

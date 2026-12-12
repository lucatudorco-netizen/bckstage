# 20 · Aplicația în română (decis de Dennis, 12 dec, seara)

Tot ce vede utilizatorul e în **română**: ecranele, butoanele, mesajele de eroare, notificările, mesajul boxei, recomandările și explicațiile generate de server și de AI. Codul, comentariile și commit-urile rămân în engleză.

Excepție: **caption-urile postărilor** rămân în limba și vocea artistului (din `voice.language`), nu le traducem.

## Ton

- Ca un manager de turneu calm care vorbește cu un artist, nu ca un software. Tutuire („tu”), propoziții scurte, cuvinte de zi cu zi.
- **Puțin text.** Un titlu și cel mult o propoziție sub el. Dacă un subtitlu repetă titlul, îl scoatem. Explicațiile lungi stau ascunse după „De ce?” sau „Detalii”.
- Fără semne de exclamare în serie, fără jargon de marketing („engagement”, „reach”, „funnel”), fără „vă rugăm”.
- Butoanele spun acțiunea, la imperativ: „Aprobă”, „Încarcă video”, „Fă un plan”.
- Cifrele rămân cu sursa și data (non-negotiable 2): „Simulat, actualizat azi la 06:00”.

## Rămân în engleză

Cuvinte pe care artiștii le folosesc deja așa sau care, traduse, s-ar înțelege greșit:

**caption**, **hashtag**, **stream / stream-uri**, **like-uri**, **single**, **feat.**, **trend**, **hook**, **reel**, **story**, **Shorts**, **playlist**, **feed**, **TikTok / Instagram / YouTube / Spotify**, **AI**, **Breakout radar** (nume de funcție).

## Glosar

| Engleză | Română |
|---|---|
| Today (tab) | Azi |
| Calendar | Calendar |
| Tools | Unelte |
| Analytics | Statistici |
| Profile | Profil |
| Rider / Your rider | Profilul tău de artist |
| post / planned post | postare / postare planificată |
| plan, timeline | plan |
| New plan | Plan nou |
| release | lansare |
| show, concert | concert |
| goal | obiectiv |
| approve / reject | Aprobă / Nu (respinge) |
| publish / posted | publică / publicat |
| missed | ratat |
| deadline | termen |
| key moment | moment important |
| views | vizualizări |
| followers | urmăritori |
| monthly listeners | ascultători lunari |
| median / your typical post | de obicei / o postare obișnuită a ta |
| 2.0× your median | de 2 ori mai mult decât de obicei |
| What worked | Ce a mers |
| pillar (content pillar) | tip de conținut |
| format | format |
| upload | încarcă |
| connected accounts | conturi conectate |
| quiet hours | ore de liniște |
| notifications | notificări |
| label / record label | casă de discuri |
| roster | artiștii tăi |
| seats | locuri |
| Simulated | Simulat |
| updated today at 06:00 | actualizat azi la 06:00 |
| We don't have your TikTok views | Nu avem vizualizările tale de pe TikTok |
| Loading | Se încarcă |
| Something went wrong / Try again | Ceva n-a mers / Încearcă din nou |
| Back / Next / Done / Cancel | Înapoi / Continuă / Gata / Anulează |

## Formate

- Date: `ro-RO`, de ex. „sâmbătă, 12 decembrie”, „sâm. 20 dec.”, „Azi”, „Mâine”, „Ieri”, „în 3 zile”.
- Ore: 24h, „19:00”.
- Numere: păstrăm forma scurtă `52.4K`, `1.3M` (artiștii le citesc așa pe toate platformele). Numerele întregi cu separator românesc: `41.300`.
- Procente: `+18%`, `−3,2%`.

## Pentru Track A (demo)

Ecranele comune sunt deja traduse după acest ghid. Fișierele noi din `apps/web/app/demo/**` și `apps/web/components/demo/**` se scriu tot în română, cu glosarul de mai sus.

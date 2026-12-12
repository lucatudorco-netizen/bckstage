# 03 — Agenții AI

Cei trei agenți de pe board sunt apeluri Claude cu output structurat, orchestrate din cod (worker). Nu sunt agenți autonomi cu unelte, pentru că așa sunt mai previzibili, mai ieftini și mai ușor de depanat.

## Setări comune

- SDK: `@anthropic-ai/sdk`. Model: **`claude-opus-5-5`** (cerut explicit).
- Output: `client.messages.parse({ ..., output_config: { format: zodOutputFormat(Schema), effort } })`. Schemele Zod stau în `packages/core/src/contracts/agents.ts`. `parsed_output` poate fi `null`, deci îl verificăm.
- **Effort:** default `medium` (setat explicit). `high` pentru `persona.build` și critic.
- Thinking: adaptive (implicit pe Opus 5.5; nu se poate dezactiva, deci nu trimitem `thinking: disabled`).
- **Refuzuri:** verificăm `stop_reason === "refusal"` înainte să citim conținutul. Activăm fallback-ul server-side (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`).
- **Imagini:** copertele postărilor și capturile de ecran se trimit ca blocuri `image`. Claude citește din capturi cifrele de vizualizări când nu avem API.
- **Prompt caching:** fișa personajului și postările artistului stau într-un bloc de sistem stabil, cu `cache_control`. Ce variază (întrebările, data) vine după.
- Fiecare apel se loghează în `agent_runs` (tokeni, cost, durată), ca să vedem câți bani ard din cei ~100 $.
- **Cost estimat** (4 $ / 20 $ per milion de tokeni): un persona ~0,20-0,40 $, un timeline cu critic ~0,30-0,60 $, o descriere ~0,02 $, recomandarea zilei ~0,03 $/artist. 100 $ ajung pentru dezvoltare și demo, dacă refolosim output-urile la testele de UI în loc să regenerăm.

## Contractele (schițe Zod; forma finală în `contracts/agents.ts`)

```ts
DataRef = { type: "post" | "metric" | "release" | "answer" | "trend", id: string, label: string } // „studio posts avg 2.1× views”

PersonaSheet = {
  who: string,                       // 2-3 propoziții: cine e artistul
  genre: string, scene: string, careerStage: "emerging" | "developing" | "established",
  contentPillars: { name: string, share: number, evidence: DataRef[] }[],  // ce face de obicei
  neverDoes: { item: string, reason: string, from: "artist" | "data" | "rejections" }[],
  voice: { tone: string, captionLength: "1-3 words" | "short" | "long", language: string,
           emoji: "none" | "rare" | "frequent", examples: string[] },
  topPosts: { postId: string, why: string }[],
  bestTimes: { platform: string, day: string, hour: string, evidence: DataRef[] }[],
  audience: { topCities: string[], mainPlatform: string },
  similarArtists: { name: string, why: string }[],
  selfVsData: { claim: string, reality: string }[],  // unde ce spune artistul diferă de ce postează
  dataGaps: { what: string, impact: string, fix: string }[]
}

TimelineBrief = { goal, deadline, type, period, postsCount, release?, constraints: string[], openQuestions: string[] }

IdeaPool = { ideas: { title, format, platform, rationale, fitsPersonaBecause, evidence: DataRef[], source: "artist_history" | "similar_artist" | "trend" }[],
             excluded: { title, reason }[] }

PlannerOutput = { posts: PlannedPostDraft[], questions: { question, options?: string[] }[] }
PlannedPostDraft = { date, time, platforms[], format, title, script, caption, hashtags[], why: string, dataRefs: DataRef[], servesGoal: string }

CriticVerdict = { postIndex: number, verdict: "approve" | "reject", reason: string, violated?: string, fix?: string }[]
```

## Agent 1 — Analiza

**Onboarding (`persona.build`).** Primește:

- ultimele 30-50 de postări per platformă, cu descriere, copertă, metrici și dată;
- cifrele (Spotify/Chartmetric/YouTube, unde există);
- capturile urcate.

Calculul care se poate face fără AI se face în **cod, înaintea LLM-ului**:

- media per format;
- multiplul fiecărei postări față de mediana artistului;
- cea mai bună zi și oră;
- frecvența de postare.

Agent 1 primește numerele deja calculate. Așa nu poate inventa statistici.

Iese **draftul de `PersonaSheet`**, fără câmpurile care țin de răspunsurile artistului.

**Timeline (pasul 2).** Primește `TimelineBrief`, persona și materialul de comparație:

- top postări ale artiștilor similari;
- trendurile din `trends`.

Iese `IdeaPool`. Regula: o idee bazată pe un trend intră doar dacă se leagă de un pilon de conținut existent. Altfel ajunge în `excluded`, cu motivul.

## Agent 2 — Asistentul (și criticul)

Are trei roluri, cu prompturi separate:

1. **Sinteză la onboarding:** draftul de persona plus răspunsurile la întrebări dau `PersonaSheet` final. Completează `selfVsData` și `neverDoes` (din spusele artistului).
2. **Sinteză la timeline:** răspunsurile din wizard, persona și obiectivul dau `TimelineBrief`.
3. **Critic** (pe board: „Asistentul aprobă sau respinge”). Primește fiecare `PlannedPostDraft` și persona, și returnează `CriticVerdict`. **Respinge** dacă:
   - formatul e interzis și nu apare în `contentPillars` (vezi lista de mai jos);
   - contrazice `neverDoes` sau preferințele învățate din respingeri;
   - `why` nu citează date ale artistului (`dataRefs` gol sau generic);
   - nu servește obiectivul timeline-ului;
   - vocea descrierii nu se potrivește (ex. descriere lungă pentru un artist care scrie 2-3 cuvinte).

   Ce e respins se întoarce la Agent 3 cu motivul și `fix`, pentru maximum 2 runde. După 2 runde postarea e eliminată.

**Formate interzise implicit** (dacă nu sunt deja în stilul artistului): scheciuri, fit check-uri, provocări de dans, POV-uri, „get ready with me”, farse, reacții la sunete în trend fără legătură cu piesa, lip-sync pe piesele altora, „storytime” vorbit la cameră (pentru artiștii care nu vorbesc la cameră).

## Agent 3 — Planner (copywriting)

Primește `TimelineBrief`, `IdeaPool`, persona, termenele lansării, momentele de nerefuzat și calendarul existent. Iese `PlannerOutput`.

- **Reguli de scris** (în prompt): vorbește în vocea din `voice.examples`; scriptul are cadrul, durata, ce se filmează și primele 2 secunde (hook-ul); descrierea respectă `captionLength`; fără hashtag-uri generice gen #fyp spam (maximum 3-5, relevante).
- Datele postărilor cad pe `bestTimes`, iar termenele lansării sunt respectate.
- Dacă îi lipsește ceva esențial, întoarce `questions[]`. Pipeline-ul trece în `needs_input`, apare pop-up-ul, iar după răspuns se reia **doar** Agent 3.
- **Modul descriere:** primește videoclipul urcat (frame-uri cheie extrase cu ffmpeg, ca imagini), slotul din calendar și persona. Întoarce descrierea și hashtag-urile, iar criticul le verifică.

## Recomandarea zilei (Analytics)

Este Agent 2, într-un apel scurt. Primește:

- metricile pe 7 și 30 de zile;
- calendarul (ce s-a postat, ce s-a ratat);
- trendurile filtrate și obiectivul.

Întoarce 1-3 recomandări, fiecare cu `why` și `dataRefs`. Exemple:

- „Track X is still growing, don't drop it”;
- „12 days without a post, your studio clips do 2× — post one”.

## Ce e cod, nu AI

Termenele lansării, momentele de nerefuzat (praguri, aniversări), Breakout Radar (accelerarea creșterii), statisticile per format și detectarea zilelor ratate sunt **reguli deterministe** în `packages/core/src/rules`. LLM-ul doar le formulează frumos.

## Cum verificăm calitatea (în paralel, pe Track B)

- Rulăm pipeline-ul pe cei 3 artiști demo: trap underground, pop, folk.
- Criteriile: nicio idee de influencer trece de critic; fiecare `why` citează date; vocea descrierilor seamănă cu `voice.examples`.
- Exemplele din `fixtures/` sunt etalonul. De exemplu, la trap, „dance challenge on the chorus” trebuie să fie respins.

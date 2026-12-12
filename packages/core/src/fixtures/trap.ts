import type { ArtistFixture } from "./types";
import { plannedPostId } from "./build";

/**
 * Trap demo artist (P0 card): underground, studio snippets and live clips with
 * the crew, dark aesthetic, 2-3 word captions, never talks to the camera.
 * New single "Beton" in 3 weeks.
 */
export const trap: ArtistFixture = {
  key: "trap",
  name: "NOVAC",
  genre: "Trap",
  city: "București",
  country: "RO",
  handles: { tiktok: "novac.wav", instagram: "novac.wav", youtube: "novacwav" },
  spotifyArtistId: "demo-novac",
  postCount: 30,
  spanDays: 60,
  baseViews: { tiktok: 9000, instagram: 3500 },
  slots: [
    { weekday: 1, time: "23:00" },
    { weekday: 3, time: "22:30" },
    { weekday: 5, time: "23:30" },
    { weekday: 6, time: "21:00" },
  ],
  pillars: [
    {
      key: "studio_snippet",
      name: "Fragmente din studio",
      platforms: ["tiktok", "instagram"],
      weight: 4,
      multiplier: 2.1,
      captions: ["3am sesiune", "bas greu", "studio iar", "sună bine?", "aproape gata", "beton.", "altă noapte", "nu dorm", "încă una", "neon pe beton"],
      sounds: ["NOVAC - Beton (snippet)", "NOVAC - Fum (unreleased)"],
    },
    {
      key: "live_crew",
      name: "Clipuri live cu crew-ul",
      platforms: ["tiktok", "instagram"],
      weight: 3,
      multiplier: 1.4,
      captions: ["crew-ul meu", "live vineri", "doar noi", "toată sala", "fum și bas", "în cartier"],
    },
    {
      key: "dark_visual",
      name: "Vizualuri întunecate și teasere",
      platforms: ["instagram"],
      weight: 2,
      multiplier: 0.8,
      captions: ["21.", "curând", "noapte", "—", "beton"],
    },
    {
      key: "night_drive",
      name: "Condus noaptea",
      platforms: ["tiktok"],
      weight: 1.5,
      multiplier: 1.0,
      captions: ["la volan", "oraș gol", "fără somn", "4am"],
      sounds: ["NOVAC - Fum (unreleased)"],
    },
  ],
  hits: [2, 9],
  metrics: [
    { platform: "tiktok", metric: "followers", today: 18_400, dailyGrowth: 0.006 },
    { platform: "instagram", metric: "followers", today: 9_100, dailyGrowth: 0.003 },
    { platform: "spotify", metric: "monthly_listeners", today: 22_300, dailyGrowth: 0.004 },
    { platform: "youtube", metric: "subscribers", today: 3_150, dailyGrowth: 0.002 },
    { platform: "tiktok", metric: "views_7d", today: 61_000, dailyGrowth: 0.01 },
    // Older songs (for "Best songs"): streams per track.
    { platform: "spotify", metric: "song_streams", subject: "Doar noi", today: 184_300, dailyGrowth: 0.004 },
    { platform: "spotify", metric: "song_streams", subject: "3AM", today: 96_500, dailyGrowth: 0.002 },
    { platform: "spotify", metric: "song_streams", subject: "Asfalt", today: 41_800, dailyGrowth: 0.006 },
  ],
  release: { title: "Beton", type: "single", offset: 21 },
  goal: { title: "Beton → 50K stream-uri în prima lună", metric: "spotify:streams", subject: "Beton", target: 50_000, deadlineOffset: 51 },
  answers: (ctx) => ({
    goal: "Beton la 50K stream-uri în prima lună",
    yearsMakingMusic: 4,
    release: { title: "Beton", date: ctx.releaseDate },
    threeWords: ["întunecat", "crud", "noapte"],
    neverDo: "Fără dans, fără scenete, nu vorbesc la cameră.",
  }),
  persona: (ctx) => ({
    who: "NOVAC e artist de trap underground din București. Lasă muzica și noaptea să vorbească: fragmente din studio, clipuri live cu crew-ul și vizualuri întunecate. Nu vorbește niciodată la cameră.",
    genre: "Trap",
    scene: "Trap underground din București",
    careerStage: "emerging",
    contentPillars: ["studio_snippet", "live_crew", "dark_visual", "night_drive"].map((key) => ({
      name: { studio_snippet: "Fragmente din studio", live_crew: "Clipuri live cu crew-ul", dark_visual: "Vizualuri întunecate și teasere", night_drive: "Condus noaptea" }[key]!,
      share: Number(ctx.share(key).toFixed(2)),
      evidence: ctx.pillarRefs(key, 1),
    })),
    neverDoes: [
      { item: "Provocări de dans", reason: "Ai spus-o la început și ai respins-o de două ori", from: "artist" },
      { item: "Vorbit la cameră", reason: "Nu vorbești în niciuna din cele 30 de postări", from: "data" },
      { item: "Scenete", reason: "Ai spus-o la început", from: "artist" },
      { item: "Sunete trend care nu sunt piesele tale", reason: "Folosești doar muzica ta", from: "data" },
    ],
    voice: {
      tone: "Întunecat, minimal, sigur pe el",
      captionLength: "1-3 words",
      language: "Română, litere mici, argou de stradă",
      emoji: "none",
      examples: ["3am sesiune", "bas greu", "crew-ul meu", "beton.", "la volan"],
    },
    topPosts: ctx.top(3).map((p) => ({
      postId: p.id,
      why: `${p.format === "studio_snippet" ? "Piesă nelansată, din studio" : "Moment crud cu crew-ul"}: ${p.views.toLocaleString("ro-RO")} vizualizări`,
    })),
    bestTimes: [
      { platform: "tiktok", day: "sâmbătă", hour: "23:30", evidence: ctx.top(1, "studio_snippet").map((p) => ctx.postRef(p)) },
      { platform: "instagram", day: "joi", hour: "22:30", evidence: ctx.top(1, "live_crew").map((p) => ctx.postRef(p)) },
    ],
    audience: { topCities: ["București", "Ploiești", "Constanța"], mainPlatform: "tiktok" },
    similarArtists: [
      { name: "Grey Mile", why: "Același format întunecat din studio, a crescut întâi pe TikTok" },
      { name: "Sabo K", why: "Underground din București, clipuri live cu crew-ul" },
    ],
    selfVsData: [
      {
        claim: "Live-ul e punctul meu forte",
        reality: `Clipurile live: ${ctx.x(ctx.multiple("live_crew"))} față de o postare obișnuită; fragmentele din studio: ${ctx.x(ctx.multiple("studio_snippet"))}`,
      },
    ],
    dataGaps: [
      { what: "Acoperirea și salvările pe Instagram", impact: "Vedem doar vizualizările publice", fix: "Conectează Instagram" },
      { what: "Stream-uri Spotify pe fiecare piesă", impact: "Obiectivul Beton se poate urmări abia după lansare", fix: "Îl urmărim automat din ziua lansării" },
    ],
  }),
  planned: (ctx) => {
    const studio = ctx.pillarRefs("studio_snippet");
    const live = ctx.pillarRefs("live_crew");
    const release = ctx.releaseRef("Beton iese în 21 de zile");
    return [
      { offset: -9, time: "23:00", platforms: ["tiktok"], format: "studio_snippet", title: "Studio: hook-ul din Fum", script: "15s, lampă roșie, o dublă.", caption: "nu dorm", hashtags: ["#trapromanesc"], why: "Fragmentele din studio sunt formatul tău cel mai bun.", refs: studio, status: "posted" },
      { offset: -6, time: "22:30", platforms: ["instagram"], format: "live_crew", title: "Crew-ul la concertul de vineri", script: "20s din public, telefonul jos.", caption: "crew-ul meu", hashtags: [], why: "Clipurile live merg bine la tine pe Instagram.", refs: live, status: "posted" },
      { offset: -4, time: "21:00", platforms: ["tiktok"], format: "night_drive", title: "Condus noaptea, Fum instrumental", script: "Luminile orașului, fără față, 12s.", caption: "oraș gol", hashtags: [], why: "Drumurile de noapte țin atmosfera între lansări.", refs: ctx.pillarRefs("night_drive", 1), status: "posted" },
      { offset: -2, time: "23:30", platforms: ["tiktok", "instagram"], format: "studio_snippet", title: "Studio: primul teaser Beton", script: "8s doar cu beat-ul, ecran negru la final.", caption: "curând", hashtags: ["#beton"], why: "Teaser pentru single, pe formatul tău cel mai bun.", refs: [...studio, release], status: "posted" },
      {
        offset: 0,
        time: "23:00",
        platforms: ["tiktok", "instagram"],
        format: "studio_snippet",
        title: "Fragment din studio: hook-ul Beton",
        script: "15s, telefonul pe birou, doar lampa roșie. Primele 2 secunde: 808-ul pe „beton”. O dublă, fără vorbit, tăiat pe beat. La final: „21.”",
        caption: "beton. 21.",
        hashtags: ["#beton", "#trapromanesc"],
        why: `Fragmentele din studio fac ${ctx.vs("studio_snippet")}. Azi, cu 21 de zile înainte, anunți data.`,
        refs: [...studio, release],
        status: "approved",
      },
      { offset: 2, time: "22:30", platforms: ["instagram", "tiktok"], format: "live_crew", title: "Crew-ul aude Beton prima dată", script: "Telefon ascuns în mașină, crew-ul reacționează la drop. 20s, fără text pe ecran.", caption: "prima dată", hashtags: ["#beton"], why: `Clipurile cu crew-ul fac ${ctx.vs("live_crew")}. Prima ascultare face cunoscută data.`, refs: live, status: "approved" },
      { offset: 4, time: "21:00", platforms: ["tiktok"], format: "night_drive", title: "Condus noaptea, Beton instrumental", script: "12s, ștergătoare și luminile orașului, doar beat-ul.", caption: "la volan", hashtags: [], why: "Ține piesa în urechile lumii, fără s-o dai toată.", refs: ctx.pillarRefs("night_drive", 1), status: "approved" },
      { offset: 9, time: "23:00", platforms: ["tiktok", "instagram"], format: "studio_snippet", title: "Studio: a doua strofă, pre-save în bio", script: "15s din a doua strofă, lampă roșie, o dublă.", caption: "pre-save. bio.", hashtags: ["#beton"], why: "Al doilea fragment, la ora ta cea mai bună: sâmbătă noaptea.", refs: [...studio, release], status: "approved" },
      { offset: 14, time: "23:30", platforms: ["instagram"], format: "dark_visual", title: "Teaser: coperta", script: "Coperta fixă, zoom lent, 6s din intro.", caption: "7.", hashtags: [], why: "Teaser cu 7 zile înainte; vizualurile duc numărătoarea.", refs: [ctx.releaseRef("Beton iese în 7 zile")], status: "approved" },
    ];
  },
  keyMoments: (ctx) => {
    const tt = ctx.growth("followers");
    return [
      {
        offset: -3,
        title: "Ai trecut de 18K urmăritori pe TikTok",
        description: `Acum ${ctx.short(tt.today)}, ${ctx.pct(tt.change)} săptămâna asta. Mai ales datorită fragmentelor din studio.`,
      },
    ];
  },
  daily: (ctx) => ({
    mascotMessage: {
      text: `Azi: 15 secunde în studio, o dublă. Fragmentele din studio fac ${ctx.vs("studio_snippet")}.`,
      pose: "nudge",
      deepLink: `/post/${plannedPostId("trap", 0)}`,
      dataRefs: ctx.pillarRefs("studio_snippet", 0),
    },
    recommendations: [
      {
        title: "Anunță Beton azi",
        body: "Mai sunt 21 de zile. Postează data și linkul de pre-save cu un fragment din studio.",
        why: `E termenul de anunț, iar fragmentele din studio sunt formatul tău cel mai bun (${ctx.x(ctx.multiple("studio_snippet"))}).`,
        dataRefs: [...ctx.pillarRefs("studio_snippet", 1), ctx.releaseRef("Beton iese în 21 de zile")],
        action: { label: "Deschide postarea de azi", deepLink: `/post/${plannedPostId("trap", 0)}` },
      },
    ],
  }),
  preferences: [{ kind: "rejected_format", value: "Provocări de dans", learnedFrom: 2 }],
};

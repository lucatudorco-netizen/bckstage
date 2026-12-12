import type { ArtistFixture } from "./types";
import { plannedPostId } from "./build";

/**
 * Pop demo artist (P0 card): clean clips, talks to fans, behind the scenes,
 * acoustic versions. Single "Neon" came out 10 days ago and is still growing.
 */
export const pop: ArtistFixture = {
  key: "pop",
  name: "Mira Vale",
  genre: "Pop",
  city: "București",
  country: "RO",
  handles: { tiktok: "miravale", instagram: "mira.vale", youtube: "miravalemusic" },
  spotifyArtistId: "demo-mira-vale",
  postCount: 32,
  spanDays: 50,
  baseViews: { tiktok: 22_000, instagram: 9_000, youtube: 4_000 },
  slots: [
    { weekday: 0, time: "18:00" },
    { weekday: 2, time: "19:00" },
    { weekday: 4, time: "18:30" },
    { weekday: 5, time: "12:00" },
    { weekday: 6, time: "19:00" },
  ],
  pillars: [
    {
      key: "acoustic",
      name: "Variante acustice",
      platforms: ["tiktok", "instagram", "youtube"],
      weight: 3,
      multiplier: 2.4,
      captions: [
        "Neon, but just me and a piano 🎹",
        "stripped back version of Neon",
        "acoustic Neon at 1am",
        "you asked for the acoustic one",
        "piano version, one take",
        "this one hits different slowed down",
      ],
    },
    {
      key: "fan_talk",
      name: "Vorbit cu fanii",
      platforms: ["tiktok"],
      weight: 3,
      multiplier: 1.6,
      captions: [
        "replying to your comments about Neon",
        "you made Neon happen. thank you",
        "answering your questions from last night's live",
        "which line from Neon is yours?",
        "the real story behind Neon",
      ],
    },
    {
      key: "bts",
      name: "Din culise",
      platforms: ["instagram", "tiktok"],
      weight: 2.5,
      multiplier: 1.1,
      captions: ["a day in the studio with the band", "making of the Neon video", "vocal booth chaos", "rehearsal before the show"],
    },
    {
      key: "performance",
      name: "Clipuri de pe scenă",
      platforms: ["instagram", "youtube"],
      weight: 2,
      multiplier: 1.0,
      captions: ["Neon live at Control", "full performance, link in bio", "from last night's show"],
    },
    {
      key: "lyrics",
      name: "Fragmente din versuri",
      platforms: ["tiktok"],
      weight: 1.5,
      multiplier: 0.8,
      captions: ["lyrics I almost cut from Neon", "a verse that didn't make it"],
    },
  ],
  hits: [1, 5],
  metrics: [
    {
      platform: "spotify",
      metric: "streams",
      subject: "Neon",
      today: 52_400,
      dailyGrowth: 0,
      // Released 10 days ago: no data before release, then a growing curve.
      curve: (d) => (d > 10 ? null : Math.round(52_400 * Math.pow((10 - d) / 10, 1.4))),
    },
    { platform: "spotify", metric: "monthly_listeners", today: 118_400, dailyGrowth: 0.009 },
    { platform: "tiktok", metric: "followers", today: 64_200, dailyGrowth: 0.005 },
    { platform: "instagram", metric: "followers", today: 41_300, dailyGrowth: 0.003 },
    { platform: "youtube", metric: "subscribers", today: 12_100, dailyGrowth: 0.002 },
    // Older songs (for "Best songs"); Neon's streams are the series above.
    { platform: "spotify", metric: "song_streams", subject: "Lumini", today: 212_600, dailyGrowth: 0.002 },
    { platform: "spotify", metric: "song_streams", subject: "Acasă", today: 88_900, dailyGrowth: 0.001 },
  ],
  release: { title: "Neon", type: "single", offset: -10 },
  goal: { title: "Neon → 100K stream-uri", metric: "spotify:streams", subject: "Neon", target: 100_000, deadlineOffset: 20 },
  answers: () => ({
    goal: "Neon la 100K stream-uri",
    yearsMakingMusic: 6,
    release: null,
    threeWords: ["caldă", "sinceră", "luminoasă"],
    neverDo: "Fără farse și fără fit check-uri. Nu sunt cont de modă.",
  }),
  persona: (ctx) => ({
    who: "Mira Vale e artistă pop din București și scrie în engleză. Fanii vin pentru vocea de aproape: variante acustice, răspunsuri la comentarii și momente din culise cu trupa.",
    genre: "Pop",
    scene: "Pop românesc, în engleză",
    careerStage: "developing",
    contentPillars: ["acoustic", "fan_talk", "bts", "performance", "lyrics"].map((key) => ({
      name: { acoustic: "Variante acustice", fan_talk: "Vorbit cu fanii", bts: "Din culise", performance: "Clipuri de pe scenă", lyrics: "Fragmente din versuri" }[key]!,
      share: Number(ctx.share(key).toFixed(2)),
      evidence: ctx.pillarRefs(key, 1),
    })),
    neverDoes: [
      { item: "Farse", reason: "Ai spus-o la început", from: "artist" },
      { item: "Fit check-uri", reason: "„Nu sunt cont de modă”", from: "artist" },
      { item: "Lip-sync pe piesele altora", reason: "Nu apare în postările tale; cânți mereu live", from: "data" },
    ],
    voice: {
      tone: "Caldă, deschisă, vorbește cu fanii ca cu prietenii",
      captionLength: "short",
      language: "Engleză",
      emoji: "rare",
      examples: ["you asked for the acoustic one", "which line from Neon is yours?", "you made Neon happen. thank you"],
    },
    topPosts: ctx.top(3).map((p) => ({ postId: p.id, why: `${p.format === "acoustic" ? "Variantă acustică" : "Vorbește direct cu fanii"}: ${p.views.toLocaleString("ro-RO")} vizualizări` })),
    bestTimes: [
      { platform: "tiktok", day: "duminică", hour: "19:00", evidence: ctx.top(1, "acoustic").map((p) => ctx.postRef(p)) },
      { platform: "instagram", day: "vineri", hour: "18:30", evidence: ctx.top(1, "bts").map((p) => ctx.postRef(p)) },
    ],
    audience: { topCities: ["București", "Cluj-Napoca", "Londra"], mainPlatform: "tiktok" },
    similarArtists: [
      { name: "Elle Moraru", why: "Variantele acustice ale single-urilor îi aduc stream-uri" },
      { name: "Daria Lune", why: "Pop în engleză din România, răspunde fanilor pe TikTok" },
    ],
    selfVsData: [
      {
        claim: "Fanii mei vin pentru clipurile lucrate",
        reality: `Variantele acustice: ${ctx.x(ctx.multiple("acoustic"))}, vorbitul cu fanii: ${ctx.x(ctx.multiple("fan_talk"))}; clipurile lucrate de pe scenă: ${ctx.x(ctx.multiple("performance"))}`,
      },
    ],
    dataGaps: [
      { what: "De unde vin stream-urile Neon", impact: "Nu putem separa playlisturile de fani", fix: "Încă nu se poate automat: Spotify nu arată asta public" },
      { what: "Cât timp sunt urmărite Shorts pe YouTube", impact: "Vedem doar vizualizările", fix: "Conectează YouTube" },
    ],
  }),
  planned: (ctx) => {
    const acoustic = ctx.pillarRefs("acoustic");
    const fans = ctx.pillarRefs("fan_talk");
    const neonGrowth = ctx.growth("streams", "Neon");
    const neon = ctx.metricRef("streams", `Neon: ${ctx.short(neonGrowth.today)} stream-uri, ${ctx.pct(neonGrowth.change)} față de săptămâna trecută`, "Neon");
    return [
      { offset: -8, time: "19:00", platforms: ["tiktok"], format: "fan_talk", title: "Mulțumesc pentru prima săptămână", script: "Camera frontală, 20s.", caption: "you made Neon happen. thank you", hashtags: [], why: "Fanii răspund când vorbești cu ei.", refs: fans, status: "posted" },
      { offset: -5, time: "12:00", platforms: ["instagram", "youtube"], format: "acoustic", title: "Neon acustic, primul refren", script: "Pian, o dublă.", caption: "piano version, one take", hashtags: ["#neon"], why: "Variantele acustice sunt formatul tău cel mai bun.", refs: acoustic, status: "posted" },
      { offset: -3, time: "18:30", platforms: ["instagram"], format: "bts", title: "Cum s-a făcut videoclipul Neon", script: "Clipuri cu telefonul de pe platou, 25s.", caption: "making of the Neon video", hashtags: [], why: "Culisele țin Neon în feed.", refs: ctx.pillarRefs("bts", 1), status: "posted" },
      { offset: -1, time: "19:00", platforms: ["tiktok"], format: "fan_talk", title: "Răspund la comentarii", script: "Citește 3 comentarii, reacționează, 25s.", caption: "replying to your comments about Neon", hashtags: [], why: "Vorbitul cu fanii merge bine duminica.", refs: fans, status: "posted" },
      {
        offset: 0,
        time: "19:00",
        platforms: ["tiktok", "instagram", "youtube"],
        format: "acoustic",
        title: "Neon acustic: a doua strofă",
        script: "Pian acasă, lumină caldă, o dublă, 30s. Primele 2 secunde: primul vers din strofa a doua, fără intro. La final, privește în cameră și zâmbește.",
        caption: "the verse you keep asking for 🎹",
        hashtags: ["#neon", "#acoustic"],
        why: `Variantele acustice fac ${ctx.vs("acoustic")}, iar Neon încă crește de la o săptămână la alta.`,
        refs: [...acoustic, neon],
        status: "approved",
      },
      { offset: 1, time: "18:00", platforms: ["tiktok"], format: "fan_talk", title: "Mulțumesc pentru 50K", script: "Camera frontală, citește cifra din Spotify, mulțumește fanilor pe nume. 20s.", caption: "50K. because of you", hashtags: ["#neon"], why: "Neon a trecut de 50K stream-uri; mulțumirea ține ritmul.", refs: [neon, ...fans], status: "approved" },
      { offset: 3, time: "18:30", platforms: ["instagram"], format: "bts", title: "Repetiție cu trupa", script: "Trupa se încălzește pe Neon, 20s, sunet natural.", caption: "rehearsal before the show", hashtags: [], why: "Culise pe Instagram, la ora ta de vineri.", refs: ctx.pillarRefs("bts", 1), status: "approved" },
      { offset: 5, time: "12:00", platforms: ["tiktok"], format: "fan_talk", title: "Ce vers e al tău?", script: "Duet: cântă un vers și roagă fanii să răspundă cu al lor.", caption: "which line from Neon is yours?", hashtags: ["#neon"], why: "Întrebările către fani aduc cele mai multe comentarii.", refs: fans, status: "approved" },
      { offset: 8, time: "19:00", platforms: ["youtube", "instagram"], format: "acoustic", title: "Neon acustic, integral", script: "Toată piesa, pian, o dublă, urcată ca Short și ca reel.", caption: "the full acoustic one", hashtags: ["#neon"], why: "Variantele acustice sunt cele mai bune postări ale tale.", refs: acoustic, status: "approved" },
    ];
  },
  keyMoments: (ctx) => {
    const neon = ctx.growth("streams", "Neon");
    return [{ offset: -1, title: "Neon a trecut de 50K stream-uri", description: `La 10 zile după lansare, ${ctx.pct(neon.change)} față de săptămâna trecută.` }];
  },
  daily: (ctx) => {
    const neon = ctx.growth("streams", "Neon");
    const neonRef = ctx.metricRef("streams", `Neon: ${ctx.short(neon.today)} stream-uri, ${ctx.pct(neon.change)} față de săptămâna trecută`, "Neon");
    return {
      mascotMessage: {
        text: "„Neon” a trecut de 50K stream-uri. Mulțumește-le fanilor cât e proaspăt.",
        pose: "hype",
        deepLink: `/post/${plannedPostId("pop", 1)}`,
        dataRefs: [neonRef],
      },
      recommendations: [
        {
          title: "Nu lăsa Neon încă",
          body: "Încă crește de la o săptămână la alta. Ține 3 din următoarele 5 postări pe Neon.",
          why: `Stream-urile Neon: ${ctx.pct(neon.change)} săptămâna asta, iar variantele acustice sunt formatul tău cel mai bun.`,
          dataRefs: [neonRef, ...ctx.pillarRefs("acoustic", 1)],
          action: { label: "Deschide postarea de azi", deepLink: `/post/${plannedPostId("pop", 0)}` },
        },
      ],
    };
  },
  preferences: [{ kind: "rejected_format", value: "Fit check-uri", learnedFrom: 1 }],
};

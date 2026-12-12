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
  city: "Bucharest",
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
      name: "Acoustic versions",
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
      name: "Talking to fans",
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
      name: "Behind the scenes",
      platforms: ["instagram", "tiktok"],
      weight: 2.5,
      multiplier: 1.1,
      captions: ["a day in the studio with the band", "making of the Neon video", "vocal booth chaos", "rehearsal before the show"],
    },
    {
      key: "performance",
      name: "Performance clips",
      platforms: ["instagram", "youtube"],
      weight: 2,
      multiplier: 1.0,
      captions: ["Neon live at Control", "full performance, link in bio", "from last night's show"],
    },
    {
      key: "lyrics",
      name: "Lyric snippets",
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
  goal: { title: "Neon → 100K streams", metric: "spotify:streams", subject: "Neon", target: 100_000, deadlineOffset: 20 },
  answers: () => ({
    goal: "Take Neon to 100K streams",
    yearsMakingMusic: 6,
    release: null,
    threeWords: ["warm", "honest", "bright"],
    neverDo: "No pranks and no fit checks. I'm not a fashion account.",
  }),
  persona: (ctx) => ({
    who: "Mira Vale is a Bucharest pop artist who writes in English. Her fans come for the voice up close: acoustic versions, answers to their comments and behind-the-scenes moments with the band.",
    genre: "Pop",
    scene: "Romanian pop, English-language",
    careerStage: "developing",
    contentPillars: ["acoustic", "fan_talk", "bts", "performance", "lyrics"].map((key) => ({
      name: { acoustic: "Acoustic versions", fan_talk: "Talking to fans", bts: "Behind the scenes", performance: "Performance clips", lyrics: "Lyric snippets" }[key]!,
      share: Number(ctx.share(key).toFixed(2)),
      evidence: ctx.pillarRefs(key, 1),
    })),
    neverDoes: [
      { item: "Pranks", reason: "Said so in onboarding", from: "artist" },
      { item: "Fit checks", reason: "“I'm not a fashion account”", from: "artist" },
      { item: "Lip-sync to other artists' songs", reason: "Never appears in her posts; she always sings live", from: "data" },
    ],
    voice: {
      tone: "Warm, open, talks to fans like friends",
      captionLength: "short",
      language: "English",
      emoji: "rare",
      examples: ["you asked for the acoustic one", "which line from Neon is yours?", "you made Neon happen. thank you"],
    },
    topPosts: ctx.top(3).map((p) => ({ postId: p.id, why: `${p.format === "acoustic" ? "Acoustic version" : "Talking straight to fans"}: ${p.views.toLocaleString("en-US")} views` })),
    bestTimes: [
      { platform: "tiktok", day: "Sunday", hour: "19:00", evidence: ctx.top(1, "acoustic").map((p) => ctx.postRef(p)) },
      { platform: "instagram", day: "Friday", hour: "18:30", evidence: ctx.top(1, "bts").map((p) => ctx.postRef(p)) },
    ],
    audience: { topCities: ["Bucharest", "Cluj-Napoca", "London"], mainPlatform: "tiktok" },
    similarArtists: [
      { name: "Elle Moraru", why: "Acoustic versions of her singles drive her streams" },
      { name: "Daria Lune", why: "English-language pop from Romania, replies to fans on TikTok" },
    ],
    selfVsData: [
      {
        claim: "My fans come for the polished clips",
        reality: `Acoustic versions do ${ctx.x(ctx.multiple("acoustic"))} and talking to fans ${ctx.x(ctx.multiple("fan_talk"))}; polished performance clips do ${ctx.x(ctx.multiple("performance"))}`,
      },
    ],
    dataGaps: [
      { what: "Where Neon's streams come from", impact: "We can't tell playlists from fans", fix: "Not available automatically yet: Spotify doesn't share it publicly" },
      { what: "YouTube Shorts retention", impact: "We only see views", fix: "Connect YouTube" },
    ],
  }),
  planned: (ctx) => {
    const acoustic = ctx.pillarRefs("acoustic");
    const fans = ctx.pillarRefs("fan_talk");
    const neonGrowth = ctx.growth("streams", "Neon");
    const neon = ctx.metricRef("streams", `Neon: ${ctx.short(neonGrowth.today)} streams, ${ctx.pct(neonGrowth.change)} week over week`, "Neon");
    return [
      { offset: -8, time: "19:00", platforms: ["tiktok"], format: "fan_talk", title: "Thank you for week one", script: "Selfie cam, 20s.", caption: "you made Neon happen. thank you", hashtags: [], why: "Fans respond when you talk to them.", refs: fans, status: "posted" },
      { offset: -5, time: "12:00", platforms: ["instagram", "youtube"], format: "acoustic", title: "Acoustic Neon, first chorus", script: "Piano, one take.", caption: "piano version, one take", hashtags: ["#neon"], why: "Acoustic versions are your best format.", refs: acoustic, status: "posted" },
      { offset: -3, time: "18:30", platforms: ["instagram"], format: "bts", title: "Making of the Neon video", script: "Phone clips from the set, 25s.", caption: "making of the Neon video", hashtags: [], why: "Behind the scenes keeps Neon in the feed.", refs: ctx.pillarRefs("bts", 1), status: "posted" },
      { offset: -1, time: "19:00", platforms: ["tiktok"], format: "fan_talk", title: "Replying to comments", script: "Read 3 comments, react, 25s.", caption: "replying to your comments about Neon", hashtags: [], why: "Fan talk does well on Sundays.", refs: fans, status: "posted" },
      {
        offset: 0,
        time: "19:00",
        platforms: ["tiktok", "instagram", "youtube"],
        format: "acoustic",
        title: "Acoustic Neon: the second verse",
        script: "Piano at home, warm lamp, one take, 30s. First 2 seconds: the first line of the second verse, no intro. End looking at the camera, a small smile.",
        caption: "the verse you keep asking for 🎹",
        hashtags: ["#neon", "#acoustic"],
        why: `Acoustic versions do ${ctx.x(ctx.multiple("acoustic"))} your median, and Neon is still growing week over week.`,
        refs: [...acoustic, neon],
        status: "approved",
      },
      { offset: 1, time: "18:00", platforms: ["tiktok"], format: "fan_talk", title: "50K thank you", script: "Selfie cam, read the number off Spotify, thank fans by name. 20s.", caption: "50K. because of you", hashtags: ["#neon"], why: "Neon just passed 50K streams; thanking fans keeps the momentum.", refs: [neon, ...fans], status: "approved" },
      { offset: 3, time: "18:30", platforms: ["instagram"], format: "bts", title: "Rehearsal with the band", script: "Band warming up on Neon, 20s, natural sound.", caption: "rehearsal before the show", hashtags: [], why: "Behind the scenes on Instagram, your Friday slot.", refs: ctx.pillarRefs("bts", 1), status: "approved" },
      { offset: 5, time: "12:00", platforms: ["tiktok"], format: "fan_talk", title: "Which line is yours?", script: "Duet prompt: sing one line, ask fans to answer with theirs.", caption: "which line from Neon is yours?", hashtags: ["#neon"], why: "Questions to fans get the most comments.", refs: fans, status: "approved" },
      { offset: 8, time: "19:00", platforms: ["youtube", "instagram"], format: "acoustic", title: "Full acoustic Neon", script: "Full song, piano, one take, upload as a Short + Reel cut.", caption: "the full acoustic one", hashtags: ["#neon"], why: "Your acoustic versions are your top posts.", refs: acoustic, status: "approved" },
    ];
  },
  keyMoments: (ctx) => {
    const neon = ctx.growth("streams", "Neon");
    return [{ offset: -1, title: "Neon passed 50K streams", description: `10 days after release, ${ctx.pct(neon.change)} week over week.` }];
  },
  daily: (ctx) => {
    const neon = ctx.growth("streams", "Neon");
    const neonRef = ctx.metricRef("streams", `Neon: ${ctx.short(neon.today)} streams, ${ctx.pct(neon.change)} week over week`, "Neon");
    return {
      mascotMessage: {
        text: "“Neon” just passed 50K streams. Thank the fans while it's hot.",
        pose: "hype",
        deepLink: `/post/${plannedPostId("pop", 1)}`,
        dataRefs: [neonRef],
      },
      recommendations: [
        {
          title: "Don't drop Neon yet",
          body: "It's still growing week over week. Keep 3 of your next 5 posts on Neon.",
          why: `Neon streams are ${ctx.pct(neon.change)} this week, and acoustic versions are your strongest format.`,
          dataRefs: [neonRef, ...ctx.pillarRefs("acoustic", 1)],
          action: { label: "Open today's post", deepLink: `/post/${plannedPostId("pop", 0)}` },
        },
      ],
    };
  },
  preferences: [{ kind: "rejected_format", value: "Fit checks", learnedFrom: 1 }],
};

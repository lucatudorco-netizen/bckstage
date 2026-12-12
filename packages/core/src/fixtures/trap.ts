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
  city: "Bucharest",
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
      name: "Studio snippets",
      platforms: ["tiktok", "instagram"],
      weight: 4,
      multiplier: 2.1,
      captions: ["3am sesiune", "bas greu", "studio iar", "sună bine?", "aproape gata", "beton.", "altă noapte", "nu dorm", "încă una", "neon pe beton"],
      sounds: ["NOVAC - Beton (snippet)", "NOVAC - Fum (unreleased)"],
    },
    {
      key: "live_crew",
      name: "Live clips with the crew",
      platforms: ["tiktok", "instagram"],
      weight: 3,
      multiplier: 1.4,
      captions: ["crew-ul meu", "live vineri", "doar noi", "toată sala", "fum și bas", "în cartier"],
    },
    {
      key: "dark_visual",
      name: "Dark visuals and teasers",
      platforms: ["instagram"],
      weight: 2,
      multiplier: 0.8,
      captions: ["21.", "curând", "noapte", "—", "beton"],
    },
    {
      key: "night_drive",
      name: "Night drives",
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
  goal: { title: "Beton → 50K streams in its first month", metric: "spotify:streams", subject: "Beton", target: 50_000, deadlineOffset: 51 },
  answers: (ctx) => ({
    goal: "Get Beton to 50K streams in its first month",
    yearsMakingMusic: 4,
    release: { title: "Beton", date: ctx.releaseDate },
    threeWords: ["dark", "raw", "night"],
    neverDo: "No dancing, no skits, I don't talk to the camera.",
  }),
  persona: (ctx) => ({
    who: "NOVAC is an underground trap artist from Bucharest. He lets the music and the night do the talking: studio snippets, live clips with his crew and dark visuals. He never talks to the camera.",
    genre: "Trap",
    scene: "Bucharest underground trap",
    careerStage: "emerging",
    contentPillars: ["studio_snippet", "live_crew", "dark_visual", "night_drive"].map((key) => ({
      name: { studio_snippet: "Studio snippets", live_crew: "Live clips with the crew", dark_visual: "Dark visuals and teasers", night_drive: "Night drives" }[key]!,
      share: Number(ctx.share(key).toFixed(2)),
      evidence: ctx.pillarRefs(key, 1),
    })),
    neverDoes: [
      { item: "Dance challenges", reason: "Said so in onboarding and rejected twice", from: "artist" },
      { item: "Talking to the camera", reason: "None of his 30 posts has him speaking", from: "data" },
      { item: "Skits", reason: "Said so in onboarding", from: "artist" },
      { item: "Trend sounds that aren't his tracks", reason: "Every sound he uses is his own music", from: "data" },
    ],
    voice: {
      tone: "Dark, minimal, confident",
      captionLength: "1-3 words",
      language: "Romanian, lowercase, street slang",
      emoji: "none",
      examples: ["3am sesiune", "bas greu", "crew-ul meu", "beton.", "la volan"],
    },
    topPosts: ctx.top(3).map((p) => ({
      postId: p.id,
      why: `${p.format === "studio_snippet" ? "Unreleased track in the studio" : "Raw moment with the crew"}: ${p.views.toLocaleString("en-US")} views`,
    })),
    bestTimes: [
      { platform: "tiktok", day: "Saturday", hour: "23:30", evidence: ctx.top(1, "studio_snippet").map((p) => ctx.postRef(p)) },
      { platform: "instagram", day: "Thursday", hour: "22:30", evidence: ctx.top(1, "live_crew").map((p) => ctx.postRef(p)) },
    ],
    audience: { topCities: ["Bucharest", "Ploiești", "Constanța"], mainPlatform: "tiktok" },
    similarArtists: [
      { name: "Grey Mile", why: "Same dark studio-snippet format, grew on TikTok first" },
      { name: "Sabo K", why: "Bucharest underground, live clips with the crew" },
    ],
    selfVsData: [
      {
        claim: "Live is my thing",
        reality: `Live clips do ${ctx.x(ctx.multiple("live_crew"))} your median, studio snippets do ${ctx.x(ctx.multiple("studio_snippet"))}`,
      },
    ],
    dataGaps: [
      { what: "Instagram reach and saves", impact: "We only see public views", fix: "Connect Instagram" },
      { what: "Spotify streams per track", impact: "The Beton goal can't track progress until release", fix: "We start tracking it automatically on release day" },
    ],
  }),
  planned: (ctx) => {
    const studio = ctx.pillarRefs("studio_snippet");
    const live = ctx.pillarRefs("live_crew");
    const release = ctx.releaseRef("Beton out in 21 days");
    return [
      { offset: -9, time: "23:00", platforms: ["tiktok"], format: "studio_snippet", title: "Studio: Fum hook", script: "15s, red lamp, one take.", caption: "nu dorm", hashtags: ["#trapromanesc"], why: "Studio snippets are your strongest format.", refs: studio, status: "posted" },
      { offset: -6, time: "22:30", platforms: ["instagram"], format: "live_crew", title: "Crew at the Friday show", script: "20s from the crowd, phone low.", caption: "crew-ul meu", hashtags: [], why: "Live clips do well on Instagram for you.", refs: live, status: "posted" },
      { offset: -4, time: "21:00", platforms: ["tiktok"], format: "night_drive", title: "Night drive, Fum instrumental", script: "City lights, no face, 12s.", caption: "oraș gol", hashtags: [], why: "Night drives keep the mood between drops.", refs: ctx.pillarRefs("night_drive", 1), status: "posted" },
      { offset: -2, time: "23:30", platforms: ["tiktok", "instagram"], format: "studio_snippet", title: "Studio: first Beton tease", script: "8s of the beat only, screen dark at the end.", caption: "curând", hashtags: ["#beton"], why: "Teasing the single with your best format.", refs: [...studio, release], status: "posted" },
      {
        offset: 0,
        time: "23:00",
        platforms: ["tiktok", "instagram"],
        format: "studio_snippet",
        title: "Studio snippet: the Beton hook",
        script: "15s, phone on the desk, red lamp only. First 2 seconds: the 808 drop on “beton”. One take, no talking. Cut on the beat. End card: “21.”",
        caption: "beton. 21.",
        hashtags: ["#beton", "#trapromanesc"],
        why: `Your studio snippets do ${ctx.x(ctx.multiple("studio_snippet"))} your median views, and today is R−21: the date announcement.`,
        refs: [...studio, release],
        status: "approved",
      },
      { offset: 2, time: "22:30", platforms: ["instagram", "tiktok"], format: "live_crew", title: "Crew hears Beton for the first time", script: "Hidden phone in the car, crew reacting to the drop. 20s, no captions on screen.", caption: "prima dată", hashtags: ["#beton"], why: `Live/crew moments do ${ctx.x(ctx.multiple("live_crew"))}; a first-listen reaction builds the date.`, refs: live, status: "approved" },
      { offset: 4, time: "21:00", platforms: ["tiktok"], format: "night_drive", title: "Night drive, Beton instrumental", script: "12s, wipers and city lights, the beat only.", caption: "la volan", hashtags: [], why: "Keeps the track in people's ears without giving it away.", refs: ctx.pillarRefs("night_drive", 1), status: "approved" },
      { offset: 9, time: "23:00", platforms: ["tiktok", "instagram"], format: "studio_snippet", title: "Studio: second verse, pre-save in bio", script: "15s of the second verse, red lamp, one take.", caption: "pre-save. bio.", hashtags: ["#beton"], why: "Second snippet on your best slot, Saturday night.", refs: [...studio, release], status: "approved" },
      { offset: 14, time: "23:30", platforms: ["instagram"], format: "dark_visual", title: "Teaser: cover reveal", script: "Static cover, slow zoom, 6s of the intro.", caption: "7.", hashtags: [], why: "R−7 teaser; visuals carry the countdown.", refs: [ctx.releaseRef("Beton out in 7 days")], status: "approved" },
    ];
  },
  keyMoments: (ctx) => {
    const tt = ctx.growth("followers");
    return [
      {
        offset: -3,
        title: "Passed 18K followers on TikTok",
        description: `Now ${ctx.short(tt.today)}, ${ctx.pct(tt.change)} this week. Your studio snippets drove most of it.`,
      },
    ];
  },
  daily: (ctx) => ({
    mascotMessage: {
      text: `Snippet day. 15 seconds in the studio, one take. Your studio clips do ${ctx.x(ctx.multiple("studio_snippet"))} your typical post.`,
      pose: "nudge",
      deepLink: `/post/${plannedPostId("trap", 0)}`,
      dataRefs: ctx.pillarRefs("studio_snippet", 0),
    },
    recommendations: [
      {
        title: "Announce Beton today",
        body: "It's 21 days to release. Post the date and the pre-save link with a studio snippet.",
        why: `Release checklist R−21, and studio snippets are your strongest format (${ctx.x(ctx.multiple("studio_snippet"))}).`,
        dataRefs: [...ctx.pillarRefs("studio_snippet", 1), ctx.releaseRef("Beton out in 21 days")],
        action: { label: "Open today's post", deepLink: `/post/${plannedPostId("trap", 0)}` },
      },
    ],
  }),
  preferences: [{ kind: "rejected_format", value: "Dance challenges", learnedFrom: 2 }],
};

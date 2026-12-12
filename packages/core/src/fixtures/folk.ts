import type { ArtistFixture } from "./types";
import { median, plannedPostId } from "./build";
import { addDays, weekdayOf } from "../lib/dates";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
import type { FixtureContext, GeneratedPost } from "./types";

const medianViews = (ctx: FixtureContext, pick: (p: GeneratedPost) => boolean) =>
  Math.round(median(ctx.posts.filter(pick).map((p) => p.views))).toLocaleString("en-US");

/**
 * Folk demo artist (P0 card): guitar, stories, nature, concerts, long captions,
 * audience mostly on Instagram. Concert in Cluj in 2 weeks.
 */
export const folk: ArtistFixture = {
  key: "folk",
  name: "Ion Brădean",
  genre: "Folk",
  city: "Suceava",
  country: "RO",
  handles: { instagram: "ion.bradean", youtube: "ionbradean", tiktok: "ionbradean", facebook: "ionbradeanmuzica" },
  spotifyArtistId: "demo-ion-bradean",
  postCount: 28,
  spanDays: 70,
  baseViews: { instagram: 6_500, youtube: 2_500, tiktok: 1_200, facebook: 1_800 },
  slots: [
    { weekday: 1, time: "20:00" },
    { weekday: 4, time: "19:00" },
    { weekday: 6, time: "11:00" },
  ],
  pillars: [
    {
      key: "guitar_outdoors",
      name: "Guitar outdoors",
      platforms: ["instagram", "youtube"],
      weight: 3,
      multiplier: 1.8,
      captions: [
        "Am urcat azi până la stână cu chitara în spate. Piesa asta am scris-o acum doi ani, într-o iarnă grea, și abia acum îmi sună cum trebuie. Voi unde o ascultați?",
        "Dimineață la Rarău, ceață până la genunchi. Am cântat «Pe drum» pentru nimeni și pentru toată valea.",
        "Lângă foc, cu prietenii, după o zi de drum. Uneori cele mai bune versiuni ale unei piese nu ajung niciodată în studio.",
        "Toamna asta am tot cântat pe la marginea pădurii. Vă las aici una dintre serile alea.",
      ],
    },
    {
      key: "song_story",
      name: "Stories behind songs",
      platforms: ["instagram"],
      weight: 2.5,
      multiplier: 1.5,
      captions: [
        "«Pe drum» a început ca o scrisoare pentru bunicul meu. N-am trimis-o niciodată, așa că am cântat-o. Vă spun în video de ce versul trei e cel mai greu de cântat live.",
        "Piesa nouă are un vers pe care l-am rescris de unsprezece ori. Azi vă spun povestea lui.",
        "Mulți m-ați întrebat cine e fata din «Fântâna». Răspunsul e mai simplu și mai trist decât credeți.",
      ],
    },
    {
      key: "concert",
      name: "Concert clips",
      platforms: ["instagram", "facebook"],
      weight: 2,
      multiplier: 1.3,
      captions: [
        "Aseară la Iași. Sala a cântat refrenul mai tare decât mine. Mulțumesc că ați venit, ne vedem curând în Cluj.",
        "Un minut din concertul de la Suceava. Am uitat versurile la jumătate și m-ați salvat voi.",
        "Concert acustic, 80 de oameni, nicio boxă. Cele mai frumoase seri sunt cele mici.",
      ],
    },
    {
      key: "road_nature",
      name: "Road and nature",
      platforms: ["instagram"],
      weight: 1.5,
      multiplier: 0.9,
      captions: [
        "Drum lung spre Cluj, cu chitara pe bancheta din spate.",
        "Bucovina în noiembrie. Nu-mi trebuie altă inspirație.",
      ],
    },
    {
      key: "tiktok_try",
      name: "Short TikTok tries",
      platforms: ["tiktok"],
      weight: 1,
      multiplier: 0.6,
      captions: ["un refren, o chitară", "Pe drum, 15 secunde"],
    },
  ],
  hits: [3],
  metrics: [
    { platform: "instagram", metric: "followers", today: 19_800, dailyGrowth: 0.004 },
    { platform: "spotify", metric: "monthly_listeners", today: 31_200, dailyGrowth: 0.003 },
    { platform: "youtube", metric: "subscribers", today: 6_400, dailyGrowth: 0.002 },
    { platform: "tiktok", metric: "followers", today: 2_100, dailyGrowth: 0.001 },
    { platform: "facebook", metric: "followers", today: 5_400, dailyGrowth: 0.001 },
    // Songs (for "Best songs"): streams per track.
    { platform: "spotify", metric: "song_streams", subject: "Pe drum", today: 341_200, dailyGrowth: 0.001 },
    { platform: "spotify", metric: "song_streams", subject: "Dealul", today: 118_700, dailyGrowth: 0.002 },
    { platform: "spotify", metric: "song_streams", subject: "Mama", today: 61_400, dailyGrowth: 0.003 },
  ],
  release: { title: "Pe drum", type: "single", offset: -360 },
  goal: { title: "Instagram → 25K followers before the spring tour", metric: "instagram:followers", target: 25_000, deadlineOffset: 60 },
  answers: () => ({
    goal: "Grow to 25K on Instagram before the spring tour",
    yearsMakingMusic: 11,
    release: null,
    threeWords: ["honest", "rooted", "quiet"],
    neverDo: "I won't jump on trending sounds or do anything that isn't me with a guitar.",
  }),
  persona: (ctx) => ({
    who: "Ion Brădean is a folk singer-songwriter from Suceava. He writes long, honest captions and films himself with a guitar outdoors, telling the stories behind his songs. His audience lives on Instagram and comes to his concerts.",
    genre: "Folk",
    scene: "Romanian folk and singer-songwriter",
    careerStage: "developing",
    contentPillars: ["guitar_outdoors", "song_story", "concert", "road_nature", "tiktok_try"].map((key) => ({
      name: { guitar_outdoors: "Guitar outdoors", song_story: "Stories behind songs", concert: "Concert clips", road_nature: "Road and nature", tiktok_try: "Short TikTok tries" }[key]!,
      share: Number(ctx.share(key).toFixed(2)),
      evidence: ctx.pillarRefs(key, 1),
    })),
    neverDoes: [
      { item: "Trending sounds", reason: "Said so in onboarding", from: "artist" },
      { item: "Short captions with no story", reason: "His captions average 40+ words; short ones underperform", from: "data" },
      { item: "Talking-head storytime without the guitar", reason: "Rejected once: “not me”", from: "rejections" },
    ],
    voice: {
      tone: "Warm, reflective, storyteller",
      captionLength: "long",
      language: "Romanian",
      emoji: "none",
      examples: [
        "Lângă foc, cu prietenii, după o zi de drum. Uneori cele mai bune versiuni ale unei piese nu ajung niciodată în studio.",
        "Aseară la Iași. Sala a cântat refrenul mai tare decât mine.",
      ],
    },
    topPosts: ctx.top(3).map((p) => ({ postId: p.id, why: `${p.format === "guitar_outdoors" ? "Guitar outdoors" : "A story behind a song"}: ${p.views.toLocaleString("en-US")} views` })),
    bestTimes: [
      { platform: "instagram", day: "Sunday", hour: "11:00", evidence: ctx.top(1, "guitar_outdoors").map((p) => ctx.postRef(p)) },
      { platform: "instagram", day: "Tuesday", hour: "20:00", evidence: ctx.top(1, "song_story").map((p) => ctx.postRef(p)) },
    ],
    audience: { topCities: ["Cluj-Napoca", "Suceava", "Iași"], mainPlatform: "instagram" },
    similarArtists: [
      { name: "Vali Codru", why: "Romanian folk, outdoor guitar videos, sells out small venues" },
      { name: "Ana Sorescu", why: "Long storytelling captions, Instagram-first audience" },
    ],
    selfVsData: [
      {
        claim: "TikTok is where I should grow",
        reality: `His TikTok posts get a median of ${medianViews(ctx, (p) => p.platform === "tiktok")} views; guitar outdoors on Instagram gets ${medianViews(ctx, (p) => p.platform === "instagram" && p.format === "guitar_outdoors")}`,
      },
    ],
    dataGaps: [
      { what: "Ticket sales for Cluj", impact: "We can't tell if the show needs a push", fix: "Add the ticket link and sold count" },
      { what: "Instagram saves and shares", impact: "Long captions are probably saved a lot; we can't see it", fix: "Connect Instagram" },
    ],
  }),
  planned: (ctx) => {
    const outdoors = ctx.pillarRefs("guitar_outdoors");
    const story = ctx.pillarRefs("song_story");
    const cluj = ctx.metricRef("followers", "Cluj-Napoca is your #1 city", "Cluj-Napoca");
    return [
      { offset: -7, time: "20:00", platforms: ["instagram"], format: "song_story", title: "Story: the rewritten verse", script: "Guitar on lap, tell the story, play the verse.", caption: "Piesa nouă are un vers pe care l-am rescris de unsprezece ori.", hashtags: [], why: "Stories behind songs do well on Tuesday evenings.", refs: story, status: "posted" },
      { offset: -5, time: "19:00", platforms: ["instagram", "facebook"], format: "concert", title: "Iași concert clip", script: "60s from the crowd, chorus.", caption: "Aseară la Iași. Sala a cântat refrenul mai tare decât mine.", hashtags: [], why: "Concert clips sell the next shows.", refs: ctx.pillarRefs("concert", 1), status: "posted" },
      { offset: -2, time: "11:00", platforms: ["instagram", "youtube"], format: "guitar_outdoors", title: "Morning on the hill", script: "Outdoors, full song, wide shot then close.", caption: "Duminică pe deal, o piesă veche.", hashtags: [], why: `Guitar outdoors does ${ctx.x(ctx.multiple("guitar_outdoors"))} your median on Sunday mornings.`, refs: outdoors, status: "missed" },
      {
        offset: 0,
        time: "20:00",
        platforms: ["instagram"],
        format: "song_story",
        title: "The story behind “Pe drum”",
        script: "Sit outside with the guitar, 60–75s. First 2 seconds: “«Pe drum» a început ca o scrisoare…”. Tell the story, then play the first verse. Caption carries the full story.",
        caption: "«Pe drum» a început ca o scrisoare pentru bunicul meu. N-am trimis-o niciodată, așa că am cântat-o. Peste cinci zile se face un an de când e afară. Vă spun în video ce a însemnat drumul ăsta.",
        hashtags: ["#pedrum", "#folk"],
        why: `Stories behind songs do ${ctx.x(ctx.multiple("song_story"))} your median, and “Pe drum” turns 1 in 5 days.`,
        refs: [...story, ctx.releaseRef("“Pe drum” turns 1 in 5 days")],
        status: "approved",
      },
      { offset: 3, time: "19:00", platforms: ["instagram", "facebook"], format: "concert", title: "Cluj: tickets and a rehearsal clip", script: "Rehearsal at home, 45s of a song from the set list. Ticket link in caption.", caption: "Peste 11 zile la Cluj. Am repetat azi piesa cu care o să deschid. Bilete în bio.", hashtags: ["#cluj"], why: "Cluj is your #1 city; concert clips do well for you.", refs: [cluj, ...ctx.pillarRefs("concert", 1)], status: "approved" },
      { offset: 5, time: "11:00", platforms: ["instagram", "youtube"], format: "guitar_outdoors", title: "One year of “Pe drum”", script: "Same hill as the first video, play it again, 60s.", caption: "Azi se face un an de când «Pe drum» e a voastră. Am urcat din nou pe dealul unde am filmat-o prima dată.", hashtags: ["#pedrum"], why: "Release anniversary on your best slot, Sunday morning.", refs: [...outdoors, ctx.releaseRef("“Pe drum” turns 1")], status: "approved" },
      { offset: 10, time: "20:00", platforms: ["instagram"], format: "song_story", title: "Story: the song I'll play only in Cluj", script: "Guitar, close shot, tell why this one is for Cluj.", caption: "Există o piesă pe care am cântat-o o singură dată. O să o cânt din nou la Cluj.", hashtags: ["#cluj"], why: "A story post that sells the show.", refs: [...story, cluj], status: "approved" },
    ];
  },
  keyMoments: () => [
    { offset: 5, title: "“Pe drum” turns 1", description: "One year since release. A good day to play it again." },
  ],
  daily: (ctx) => ({
    mascotMessage: {
      text: `You missed ${DAY_NAMES[weekdayOf(addDays(ctx.today, -2))]}'s post. One guitar video outdoors brings it back: they do ${ctx.x(ctx.multiple("guitar_outdoors"))} your typical post.`,
      pose: "worried",
      deepLink: `/post/${plannedPostId("folk", -2)}`,
      dataRefs: ctx.pillarRefs("guitar_outdoors", 0),
    },
    recommendations: [
      {
        title: "Sell Cluj with a rehearsal clip",
        body: "The concert is in 14 days and Cluj is your top city. One rehearsal clip with the ticket link this week.",
        why: "Cluj-Napoca has the most listeners, and concert clips do well for you.",
        dataRefs: [ctx.metricRef("followers", "Cluj-Napoca is your #1 city", "Cluj-Napoca"), ...ctx.pillarRefs("concert", 1)],
        action: { label: "See this week", deepLink: "/calendar" },
      },
    ],
  }),
  shows: [{ offset: 14, city: "Cluj-Napoca", venue: "Form Space", ticketUrl: "https://example.com/tickets/cluj" }],
  preferences: [
    { kind: "rejected_format", value: "Trending sounds", learnedFrom: 1 },
    { kind: "rejected_format", value: "Talking-head storytime without the guitar", learnedFrom: 1 },
  ],
};

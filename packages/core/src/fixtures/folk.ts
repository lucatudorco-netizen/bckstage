import type { ArtistFixture } from "./types";
import { median, plannedPostId } from "./build";
import { addDays, weekdayOf, WEEKDAYS_RO } from "../lib/dates";
import type { FixtureContext, GeneratedPost } from "./types";

const medianViews = (ctx: FixtureContext, pick: (p: GeneratedPost) => boolean) =>
  Math.round(median(ctx.posts.filter(pick).map((p) => p.views))).toLocaleString("ro-RO");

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
      name: "Chitară în natură",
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
      name: "Povestea pieselor",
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
      name: "Clipuri de la concert",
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
      name: "Drum și natură",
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
      name: "Încercări scurte pe TikTok",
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
  goal: { title: "Instagram → 25K urmăritori până la turneul de primăvară", metric: "instagram:followers", target: 25_000, deadlineOffset: 60 },
  answers: () => ({
    goal: "25K pe Instagram până la turneul de primăvară",
    yearsMakingMusic: 11,
    release: null,
    threeWords: ["sincer", "cu rădăcini", "liniștit"],
    neverDo: "Nu sar pe sunete trend și nu fac nimic ce nu sunt eu cu o chitară.",
  }),
  persona: (ctx) => ({
    who: "Ion Brădean e cantautor folk din Suceava. Scrie caption-uri lungi și sincere și se filmează cu chitara în natură, spunând povestea pieselor. Publicul lui e pe Instagram și vine la concerte.",
    genre: "Folk",
    scene: "Folk și cantautori din România",
    careerStage: "developing",
    contentPillars: ["guitar_outdoors", "song_story", "concert", "road_nature", "tiktok_try"].map((key) => ({
      name: { guitar_outdoors: "Chitară în natură", song_story: "Povestea pieselor", concert: "Clipuri de la concert", road_nature: "Drum și natură", tiktok_try: "Încercări scurte pe TikTok" }[key]!,
      share: Number(ctx.share(key).toFixed(2)),
      evidence: ctx.pillarRefs(key, 1),
    })),
    neverDoes: [
      { item: "Sunete trend", reason: "Ai spus-o la început", from: "artist" },
      { item: "Caption-uri scurte, fără poveste", reason: "Caption-urile tale au în medie 40+ de cuvinte; cele scurte merg mai slab", from: "data" },
      { item: "Povești vorbite la cameră, fără chitară", reason: "Respinsă o dată: „nu sunt eu”", from: "rejections" },
    ],
    voice: {
      tone: "Cald, reflexiv, povestitor",
      captionLength: "long",
      language: "Română",
      emoji: "none",
      examples: [
        "Lângă foc, cu prietenii, după o zi de drum. Uneori cele mai bune versiuni ale unei piese nu ajung niciodată în studio.",
        "Aseară la Iași. Sala a cântat refrenul mai tare decât mine.",
      ],
    },
    topPosts: ctx.top(3).map((p) => ({ postId: p.id, why: `${p.format === "guitar_outdoors" ? "Chitară în natură" : "Povestea unei piese"}: ${p.views.toLocaleString("ro-RO")} vizualizări` })),
    bestTimes: [
      { platform: "instagram", day: "duminică", hour: "11:00", evidence: ctx.top(1, "guitar_outdoors").map((p) => ctx.postRef(p)) },
      { platform: "instagram", day: "marți", hour: "20:00", evidence: ctx.top(1, "song_story").map((p) => ctx.postRef(p)) },
    ],
    audience: { topCities: ["Cluj-Napoca", "Suceava", "Iași"], mainPlatform: "instagram" },
    similarArtists: [
      { name: "Vali Codru", why: "Folk românesc, chitară în natură, umple săli mici" },
      { name: "Ana Sorescu", why: "Caption-uri lungi cu povești, public mai ales pe Instagram" },
    ],
    selfVsData: [
      {
        claim: "Pe TikTok ar trebui să cresc",
        reality: `Pe TikTok ai de obicei ${medianViews(ctx, (p) => p.platform === "tiktok")} vizualizări; chitara în natură pe Instagram are ${medianViews(ctx, (p) => p.platform === "instagram" && p.format === "guitar_outdoors")}`,
      },
    ],
    dataGaps: [
      { what: "Biletele vândute pentru Cluj", impact: "Nu știm dacă concertul are nevoie de un impuls", fix: "Adaugă linkul de bilete și câte s-au vândut" },
      { what: "Salvările și distribuirile pe Instagram", impact: "Caption-urile lungi se salvează probabil mult; nu vedem asta", fix: "Conectează Instagram" },
    ],
  }),
  planned: (ctx) => {
    const outdoors = ctx.pillarRefs("guitar_outdoors");
    const story = ctx.pillarRefs("song_story");
    const cluj = ctx.metricRef("followers", "Cluj-Napoca e orașul tău nr. 1", "Cluj-Napoca");
    return [
      { offset: -7, time: "20:00", platforms: ["instagram"], format: "song_story", title: "Povestea versului rescris", script: "Chitara în brațe, spui povestea, cânți versul.", caption: "Piesa nouă are un vers pe care l-am rescris de unsprezece ori.", hashtags: [], why: "Poveștile pieselor merg bine marți seara.", refs: story, status: "posted" },
      { offset: -5, time: "19:00", platforms: ["instagram", "facebook"], format: "concert", title: "Clip de la concertul din Iași", script: "60s din public, refrenul.", caption: "Aseară la Iași. Sala a cântat refrenul mai tare decât mine.", hashtags: [], why: "Clipurile de la concert vând următoarele concerte.", refs: ctx.pillarRefs("concert", 1), status: "posted" },
      { offset: -2, time: "11:00", platforms: ["instagram", "youtube"], format: "guitar_outdoors", title: "Dimineață pe deal", script: "Afară, toată piesa, cadru larg, apoi aproape.", caption: "Duminică pe deal, o piesă veche.", hashtags: [], why: `Chitara în natură face ${ctx.vs("guitar_outdoors")} duminică dimineața.`, refs: outdoors, status: "missed" },
      {
        offset: 0,
        time: "20:00",
        platforms: ["instagram"],
        format: "song_story",
        title: "Povestea din spatele „Pe drum”",
        script: "Afară cu chitara, 60–75s. Primele 2 secunde: „«Pe drum» a început ca o scrisoare…”. Spui povestea, apoi cânți prima strofă. Caption-ul duce povestea întreagă.",
        caption: "«Pe drum» a început ca o scrisoare pentru bunicul meu. N-am trimis-o niciodată, așa că am cântat-o. Peste cinci zile se face un an de când e afară. Vă spun în video ce a însemnat drumul ăsta.",
        hashtags: ["#pedrum", "#folk"],
        why: `Poveștile pieselor fac ${ctx.vs("song_story")}, iar „Pe drum” împlinește un an peste 5 zile.`,
        refs: [...story, ctx.releaseRef("„Pe drum” împlinește un an peste 5 zile")],
        status: "approved",
      },
      { offset: 3, time: "19:00", platforms: ["instagram", "facebook"], format: "concert", title: "Cluj: bilete și un clip de la repetiție", script: "Repetiție acasă, 45s dintr-o piesă din concert. Linkul de bilete în caption.", caption: "Peste 11 zile la Cluj. Am repetat azi piesa cu care o să deschid. Bilete în bio.", hashtags: ["#cluj"], why: "Cluj e orașul tău nr. 1, iar clipurile de la concert merg bine la tine.", refs: [cluj, ...ctx.pillarRefs("concert", 1)], status: "approved" },
      { offset: 5, time: "11:00", platforms: ["instagram", "youtube"], format: "guitar_outdoors", title: "Un an de „Pe drum”", script: "Același deal ca în primul video, o cânți din nou, 60s.", caption: "Azi se face un an de când «Pe drum» e a voastră. Am urcat din nou pe dealul unde am filmat-o prima dată.", hashtags: ["#pedrum"], why: "Aniversarea lansării, la ora ta cea mai bună: duminică dimineața.", refs: [...outdoors, ctx.releaseRef("„Pe drum” împlinește un an")], status: "approved" },
      { offset: 10, time: "20:00", platforms: ["instagram"], format: "song_story", title: "Piesa pe care o cânt doar la Cluj", script: "Chitară, cadru strâns, spui de ce piesa asta e pentru Cluj.", caption: "Există o piesă pe care am cântat-o o singură dată. O să o cânt din nou la Cluj.", hashtags: ["#cluj"], why: "O poveste care vinde concertul.", refs: [...story, cluj], status: "approved" },
    ];
  },
  keyMoments: () => [
    { offset: 5, title: "„Pe drum” împlinește un an", description: "Un an de la lansare. Bună zi s-o cânți din nou." },
  ],
  daily: (ctx) => ({
    mascotMessage: {
      text: `Ai ratat postarea de ${WEEKDAYS_RO[weekdayOf(addDays(ctx.today, -2))]}. Un video cu chitara în natură o recuperează: ${ctx.vs("guitar_outdoors")}.`,
      pose: "worried",
      deepLink: `/post/${plannedPostId("folk", -2)}`,
      dataRefs: ctx.pillarRefs("guitar_outdoors", 0),
    },
    recommendations: [
      {
        title: "Vinde Cluj cu un clip de la repetiție",
        body: "Concertul e peste 14 zile, iar Cluj e orașul tău de top. Un clip de la repetiție cu linkul de bilete, săptămâna asta.",
        why: "Cluj-Napoca are cei mai mulți ascultători, iar clipurile de la concert merg bine la tine.",
        dataRefs: [ctx.metricRef("followers", "Cluj-Napoca e orașul tău nr. 1", "Cluj-Napoca"), ...ctx.pillarRefs("concert", 1)],
        action: { label: "Vezi săptămâna", deepLink: "/calendar" },
      },
    ],
  }),
  shows: [{ offset: 14, city: "Cluj-Napoca", venue: "Form Space", ticketUrl: "https://example.com/tickets/cluj" }],
  preferences: [
    { kind: "rejected_format", value: "Sunete trend", learnedFrom: 1 },
    { kind: "rejected_format", value: "Povești vorbite la cameră, fără chitară", learnedFrom: 1 },
  ],
};

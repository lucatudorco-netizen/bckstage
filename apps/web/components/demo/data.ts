/**
 * Everything the demo shows, in one place (plan/18-guide-demo-mode.md).
 * Numbers are 6teenmolly's real data, read from the prod DB on 12 Dec 2026.
 * The album, the single, the tracklist and the onboarding answers are invented for the demo.
 */

export const M = "/demo"; // static media folder (apps/web/public/demo)

export const artist = {
  name: "6teenmolly",
  genre: "Trap underground",
  city: "România",
  handles: {
    tiktok: "6teenmolly",
    instagram: "6teenmolly",
    youtube: "@6teenmolly-p1r",
    spotify: "open.spotify.com/artist/2dHEKBDFRQCRi5QZZLaPTD",
  },
};

export const album = {
  title: "Pretty Boy Music",
  date: "16 ianuarie",
  cover: `${M}/cover-pbm.jpg`,
  single: "GIMME 2 WEEKS",
  singleDate: "19 decembrie",
};

export type Question =
  | { q: string; kind: "choice"; options: string[]; pick: string }
  | { q: string; kind: "text"; placeholder: string };

/** The 5 onboarding questions. A click on an option moves to the next one. `pick` and `placeholder` are the answers the presenter gives. */
export const questions: Question[] = [
  { q: "Ce vrei în următoarele 3 luni?", kind: "choice", options: ["Să lansez un album", "Să cresc audiența", "Să umplu concertele", "Să mă observe o casă de discuri"], pick: "Să lansez un album" },
  { q: "De cât timp faci muzică?", kind: "choice", options: ["Sub un an", "1–2 ani", "3–5 ani", "Peste 5 ani"], pick: "3–5 ani" },
  { q: "Ce lansezi și când?", kind: "text", placeholder: "Pretty Boy Music, 16 ianuarie" },
  { q: "Trei cuvinte despre tine", kind: "text", placeholder: "crud, fără filtru, făcut în FL" },
  { q: "Ce nu faci niciodată?", kind: "choice", options: ["Dansuri și skit-uri", "Vorbit la cameră", "Farse", "Fac de toate"], pick: "Dansuri și skit-uri" },
];

/** Every number carries where it comes from. */
export type Num = { label: string; value: string; source: string };

export const stats: Num[] = [
  { label: "Ascultători lunari", value: "6.398", source: "Spotify · 12 dec" },
  { label: "Urmăritori TikTok", value: "3.511", source: "TikTok · 12 dec" },
  { label: "Vizualizări TikTok, 7 zile", value: "6.891", source: "TikTok · 12 dec" },
];

export const profile = {
  who: "Trap underground din România. Scurt, în engleză și română amestecat, cu crew-ul tău.",
  formats: [
    { name: "Din studio", count: 15 },
    { name: "Pe sunete populare", count: 8 },
    { name: "Anunțuri de lansare", count: 6 },
    { name: "Cu prietenii", count: 3 },
  ],
  totalPosts: 37,
  best: [
    { thumb: `${M}/best-1-instagram-06-27.jpg`, title: "Anunț PBM", views: "28,6K", source: "Instagram · 27 iun" },
    { thumb: `${M}/best-2-tiktok-04-16.jpg`, title: "Din studio", views: "25,6K", source: "TikTok · 16 apr" },
    { thumb: `${M}/best-3-tiktok-03-17.jpg`, title: "Din studio", views: "20,5K", source: "TikTok · 17 mar" },
  ],
  never: ["Dansuri", "Skit-uri"],
};

export const songs = [
  { title: "Team grumblebee", streams: "83,3K", cover: `${M}/song-1-team-grumblebee.jpg` },
  { title: "Cabana", streams: "39,9K", cover: `${M}/song-4-cabana.jpg` },
  { title: "OVERLY", streams: "39,4K", cover: `${M}/song-3-overly.jpg` },
  { title: "Boss", streams: "18,9K", cover: `${M}/song-2-boss.jpg` },
];
export const songsSource = "Spotify · 12 dec";

/** His real TikTok posts of the last 3 months (date, views). */
export const recentPosts = [
  { d: "13 sep", v: 12950 },
  { d: "21 sep", v: 15271 },
  { d: "28 sep", v: 16005 },
  { d: "13 oct", v: 14749 },
  { d: "19 oct", v: 11375 },
  { d: "24 oct", v: 12089 },
  { d: "27 oct", v: 10359 },
  { d: "20 nov", v: 5150 },
  { d: "4 dec", v: 7376 },
  { d: "8 dec", v: 2899 },
  { d: "9 dec", v: 3992 },
];

export type Idea = {
  date: string;
  format: string;
  title: string;
  film: string;
  why: string;
  source: string;
};

export const ideas: Idea[] = [
  {
    date: "Luni, 14 dec",
    format: "Din studio",
    title: "Refrenul, din FL",
    film: "15 secunde din GIMME 2 WEEKS, ecranul din FL Studio.",
    why: "Cel mai văzut clip al tău e din studio: 25,6K.",
    source: "TikTok · 16 apr",
  },
  {
    date: "Miercuri, 16 dec",
    format: "Anunț",
    title: "Data albumului",
    film: "Coperta și data: 16 ianuarie.",
    why: "Anunțul PBM e postarea ta cea mai văzută pe Instagram: 28,6K.",
    source: "Instagram · 27 iun",
  },
  {
    date: "Sâmbătă, 19 dec",
    format: "Anunț",
    title: "Single-ul a ieșit",
    film: "„OUT NOW” cu coperta, ca la ultima lansare.",
    why: "„OUT NOW” din octombrie a avut 12,1K.",
    source: "TikTok · 24 oct",
  },
  {
    date: "Marți, 22 dec",
    format: "Clip din videoclip",
    title: "OVERLY, clip nou",
    film: "Nimic. Tăiem 15 secunde din videoclipul OVERLY.",
    why: "OVERLY are 39,4K ascultări.",
    source: "Spotify · 12 dec",
  },
  {
    date: "Luni, 28 dec",
    format: "Cu prietenii",
    title: "Cu crew-ul",
    film: "Tu și prietenii, piesa pe fundal, 10 secunde.",
    why: "Clipul cu @ilyydavid a avut 13,7K.",
    source: "TikTok · 21 mar",
  },
  {
    date: "Sâmbătă, 16 ian",
    format: "Din studio",
    title: "Ziua albumului",
    film: "Un clip din studio cu „PBM out now”.",
    why: "15 din cele 37 de postări ale tale sunt din studio.",
    source: "TikTok, Instagram · 12 dec",
  },
];

export const rejectReasons = ["Prea devreme", "Nu e stilul meu", "Altă zi"];

export const todayPost = {
  when: "Azi, 19:00",
  title: "Teaser GIMME 2 WEEKS",
  platforms: "TikTok",
  film: "Tu, 15 secunde, piesa pe fundal.",
  why: "Cele mai văzute 5 clipuri ale tale au 13–17 secunde.",
  source: "TikTok · 12 dec",
  caption: "gimme 2 weeks. 19.12 🔒 #6teenmolly #rilist #vip",
  video: `${M}/clip-azi.mp4`,
  poster: `${M}/clip-azi.jpg`,
};

export const tip = "Azi: un teaser de 15 secunde pentru GIMME 2 WEEKS.";

/** Release calendar. Day numbers per month. */
export const calendar = {
  december: [
    { day: 12, kind: "post", label: "Teaser GIMME 2 WEEKS" },
    { day: 14, kind: "post", label: "Refrenul, din FL" },
    { day: 16, kind: "post", label: "Data albumului" },
    { day: 19, kind: "release", label: "Iese GIMME 2 WEEKS" },
    { day: 22, kind: "post", label: "OVERLY, clip nou" },
    { day: 28, kind: "post", label: "Cu crew-ul" },
  ],
  january: [
    { day: 2, kind: "deadline", label: "Link de pre-save pentru album" },
    { day: 6, kind: "deadline", label: "Trimite albumul la Spotify" },
    { day: 16, kind: "release", label: "Iese Pretty Boy Music" },
  ],
} as const;

export const refreshClips = [
  { src: `${M}/clip-overly.mp4`, poster: `${M}/clip-overly.jpg`, from: "OVERLY" },
  { src: `${M}/clip-numaram.mp4`, poster: `${M}/clip-numaram.jpg`, from: "NU MA RAM" },
  { src: `${M}/clip-everyday.mp4`, poster: `${M}/clip-everyday.jpg`, from: "Everyday" },
];

export const covers = [
  { src: `${M}/cover-pbm.jpg`, label: "Coperta ta" },
  { src: `${M}/cover-ai-1.jpg`, label: "Făcut cu AI" },
  { src: `${M}/cover-ai-2.jpg`, label: "Făcut cu AI" },
  { src: `${M}/cover-ai-3.jpg`, label: "Făcut cu AI" },
];

export const editor = {
  src: `${M}/clip-editor-source.mp4`,
  poster: `${M}/clip-editor-source.jpg`,
  text: "GIMME 2 WEEKS\n19 dec",
};

/** Every media file, preloaded when the demo starts. */
export const allMedia = {
  images: [
    album.cover,
    todayPost.poster,
    editor.poster,
    ...profile.best.map((b) => b.thumb),
    ...songs.map((s) => s.cover),
    ...refreshClips.map((c) => c.poster),
    ...covers.map((c) => c.src),
    "/mascot/speaker-line.png",
  ],
  videos: [todayPost.video, editor.src, ...refreshClips.map((c) => c.src)],
};

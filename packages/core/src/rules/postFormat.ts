import type { PostFormatKey } from "../contracts/agents";

export const POST_FORMATS = {
  music_video: "Official or self-made music video / visualizer for one of their songs",
  release_promo: "Promoting a new song or release where the song itself is the content: out now clip, pre-save, cover reveal, countdown with the song playing",
  studio_snippet: "In the studio: recording, producing, a preview of an unreleased song",
  live_crew: "Performing or vibing with their crew outside a studio (rapping in the street, cypher, car, block)",
  concert: "Live show footage: stage, crowd, festival, gig",
  acoustic: "Stripped-down or acoustic performance of their song (guitar, piano, voice)",
  lyric: "Lyrics on screen over their song (lyric video, text-on-screen snippet)",
  bts: "Behind the scenes: shoot, tour, rehearsal, everyday life around the music",
  song_story: "Explaining a song: what it is about, how it was made",
  fan_talk: "Talking to fans: Q&A, answering comments, thank-you, announcements to camera",
  dark_visual: "Moody aesthetic visual / photo carousel with their song, no performance",
  photo: "Photo or photo carousel (portrait, press photo) without a clear music angle",
  dance: "Dance or choreography",
  skit: "Comedy skit or sketch",
  lip_sync: "Lip-syncing someone else's audio",
  trend_sound: "Using a trending sound that isn't their music",
  storytime: "The artist telling a personal story (childhood, life, feelings, struggles), to camera or in a podcast/interview clip, not about a song",
  pov: "POV video: a scene acted or framed as \"POV: ...\" from the viewer's point of view",
  grwm: "Get ready with me: getting ready (makeup, outfit) while talking or with music",
  giveaway: "Giveaway or contest for fans (send something, comment, win tickets/merch)",
  announcement: "Pure logistics where the information is the content: ticket sales, dates, venues, 'watch me tonight on X'. A clip of what the artist said in a podcast or interview is storytime or song_story, not an announcement",
  other: "Truly unclear from the data",
} as const satisfies Record<PostFormatKey, string>;

export type PostFormat = PostFormatKey;
export const POST_FORMAT_KEYS = Object.keys(POST_FORMATS) as PostFormat[];
export const isPostFormat = (v: unknown): v is PostFormat => typeof v === "string" && v in POST_FORMATS;

export type FormatInput = {
  platform: string;
  caption: string;
  sound?: string | null;
  durationSec?: number | null;
  handle?: string | null;
};

export function hashtagsOf(caption: string): string[] {
  return [...caption.matchAll(/#([\p{L}\p{N}_]{2,60})/gu)].map((m) => m[1]!.toLowerCase());
}

export function isOriginalSound(sound: string | null | undefined, handle?: string | null): boolean {
  if (!sound) return false;
  if (/original sound|sunet original|son original|sonido original|suono originale|originalton|som original/i.test(sound)) return true;
  const h = handle?.replace(/^@/, "").toLowerCase();
  return !!h && sound.toLowerCase().includes(h);
}

const words = (...phrases: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${phrases.join("|")})(?![\\p{L}\\p{N}])`, "iu");

const RULES: { format: PostFormat; pattern: RegExp }[] = [
  { format: "giveaway", pattern: words("giveaway", "concurs", "c[aâ][sș]tig[aă]", "c[aâ][sș]tigi", "#giveaway") },
  { format: "grwm", pattern: words("grwm", "get ready with me", "#grwm") },
  { format: "pov", pattern: words("pov", "#pov") },
  { format: "storytime", pattern: words("storytime", "story time", "c[aâ]nd eram (mic|mic[aă])", "povestea mea", "#storytime") },
  { format: "announcement", pattern: words("bilete", "tickets", "iabilet(\\.ro)?", "ne vedem (pe|la|[iî]n|vineri|s[aâ]mb[aă]t[aă]|duminic[aă])", "sold ?out") },
  { format: "music_video", pattern: words("official (music )?video", "music video", "videoclip", "video ?clip", "visuali[sz]er", "official audio", "dir\\.? by", "dir\\.", "directed by", "regia", "regie", "#musicvideo", "#videoclip") },
  {
    format: "release_promo",
    pattern: words(
      "out now", "out (on|this) \\w+", "pre-?save", "new (single|song|album|ep|track)", "link in bio", "available (now|everywhere)", "tracklist", "cover art",
      "coming soon", "dropping", "drops (on|this|friday)", "release date", "single nou", "piesa noua", "piesă nouă", "album nou", "a ie[sș]it", "disponibil[aă]? pe", "lansare",
      "#outnow", "#newmusic", "#presave", "#newsingle",
    ),
  },
  { format: "concert", pattern: words("concert", "live (at|in|la)", "on stage", "stage", "festival", "gig", "show (last night|tonight|aseara|aseară)", "sold ?out", "crowd", "tour", "turneu", "scen[aă]", "publicul", "#concert", "#live", "#festival") },
  { format: "studio_snippet", pattern: words("studio", "studioul", "in the lab", "unreleased", "snippet", "preview", "work in progress", "wip", "beat", "producing", "recording", "[iî]nregistr\\p{L}*", "demo", "#studio", "#snippet", "#unreleased") },
  { format: "acoustic", pattern: words("acoustic", "acustic", "unplugged", "stripped", "piano version", "guitar version", "chitar[aă]", "live session", "#acoustic") },
  { format: "lyric", pattern: words("lyrics?", "versuri", "lyric video", "#lyrics", "#versuri") },
  { format: "song_story", pattern: words("story behind", "the story of", "what this song", "this song is about", "wrote this", "i wrote", "am scris", "despre pies[aă]", "meaning") },
  { format: "bts", pattern: words("behind the scenes", "bts", "on set", "backstage", "making of", "rehearsal", "repeti[tț]ii", "day in the life", "vlog", "#bts", "#behindthescenes") },
  { format: "fan_talk", pattern: words("q ?& ?a", "q and a", "answering", "thank you (all|so much|guys)", "mul[tț]umesc", "v[aă] iubesc", "ask me") },
  { format: "dance", pattern: words("dance", "dancing", "choreo(graphy)?", "#dance", "#dancechallenge") },
  { format: "skit", pattern: words("skit", "sketch", "comedy", "prank", "#skit", "#comedy") },
  { format: "lip_sync", pattern: words("lip ?sync", "#lipsync") },
];

export function classifyPostFormat(input: FormatInput): PostFormat {
  const caption = input.caption ?? "";
  const text = caption.replace(/_/g, " ");
  for (const r of RULES) if (r.pattern.test(text)) return r.format;

  const d = input.durationSec ?? null;
  if (input.platform === "youtube" && (d === null || d >= 90) && /\s[-–—]\s/.test(caption)) return "music_video";
  if (isOriginalSound(input.sound, input.handle) && d !== null && d <= 60 && /\s[-–—]\s|["“”]/.test(caption)) return "studio_snippet";
  return "other";
}

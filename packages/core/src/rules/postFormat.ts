/**
 * Post format vocabulary + the deterministic keyword classifier.
 *
 * The keys are the same ones the demo fixtures use (studio_snippet, live_crew,
 * bts…), so pillars, the critic and the planner read live posts the same way
 * they read demo posts. The live classifier (agents/classifier.ts) picks from
 * this list too; this keyword version is its fallback when Claude isn't live
 * (or fails), and is what demo artists always get.
 */
import type { PostFormatKey } from "../contracts/agents";

export const POST_FORMATS = {
  music_video: "Official or self-made music video / visualizer for one of their songs",
  release_promo: "Announcing or promoting a release: out now, pre-save, cover art reveal, tracklist, countdown",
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
  other: "Truly unclear from the data",
} as const satisfies Record<PostFormatKey, string>;

export type PostFormat = PostFormatKey;
export const POST_FORMAT_KEYS = Object.keys(POST_FORMATS) as PostFormat[];
export const isPostFormat = (v: unknown): v is PostFormat => typeof v === "string" && v in POST_FORMATS;

export type FormatInput = {
  platform: string;
  caption: string;
  /** Sound title (TikTok), e.g. "original sound - name". */
  sound?: string | null;
  durationSec?: number | null;
  /** The artist's handle on that platform (an own-audio sound often carries it). */
  handle?: string | null;
};

/** Lowercase hashtags in a caption, without "#". */
export function hashtagsOf(caption: string): string[] {
  return [...caption.matchAll(/#([\p{L}\p{N}_]{2,60})/gu)].map((m) => m[1]!.toLowerCase());
}

/** True when the sound is the creator's own audio ("original sound", "sunet original"…). */
export function isOriginalSound(sound: string | null | undefined, handle?: string | null): boolean {
  if (!sound) return false;
  if (/original sound|sunet original|son original|sonido original|suono originale|originalton|som original/i.test(sound)) return true;
  const h = handle?.replace(/^@/, "").toLowerCase();
  return !!h && sound.toLowerCase().includes(h);
}

/** Whole-word (Unicode-aware, so Romanian diacritics work) match of any phrase. Phrases are regex fragments. */
const words = (...phrases: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${phrases.join("|")})(?![\\p{L}\\p{N}])`, "iu");

// Ordered: the first matching rule wins. Looks at caption + hashtags (EN + RO).
const RULES: { format: PostFormat; pattern: RegExp }[] = [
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

/**
 * Deterministic format for one post: keyword rules over caption + hashtags,
 * then weak signals (platform, duration, original sound). "other" when unclear.
 */
export function classifyPostFormat(input: FormatInput): PostFormat {
  const caption = input.caption ?? "";
  const text = caption.replace(/_/g, " ");
  for (const r of RULES) if (r.pattern.test(text)) return r.format;

  const d = input.durationSec ?? null;
  // A long YouTube upload with a "Artist - Title" caption is almost always a music video.
  if (input.platform === "youtube" && (d === null || d >= 90) && /\s[-–—]\s/.test(caption)) return "music_video";
  // Short own-audio clip with a song-title-like caption ("Artist - Title" or quoted title): a song snippet.
  if (isOriginalSound(input.sound, input.handle) && d !== null && d <= 60 && /\s[-–—]\s|["“”]/.test(caption)) return "studio_snippet";
  return "other";
}

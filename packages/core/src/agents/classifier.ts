/**
 * Post format classifier: one cheap batched Claude call (effort "low") that tags
 * an artist's unclassified posts with a format key from rules/postFormat.ts.
 * Used only for real artists with live data; demo artists and demo mode use the
 * deterministic keyword classifier, which is also the fallback for any post the
 * model skips or when the call fails.
 */
import { PostFormatClassification } from "../contracts";
import { classifyPostFormat, hashtagsOf, isOriginalSound, POST_FORMATS, type FormatInput, type PostFormat } from "../rules/postFormat";
import { runAgent } from "./client";
import type { AgentCtx } from "./types";

export type ClassifyPost = FormatInput & { id: string };

const SYSTEM = `You classify a music artist's social media posts by FORMAT, for their marketing manager.
Pick exactly one format key per post from the list. Base it only on the data given: platform, caption, hashtags, sound, whether the sound is the artist's own audio, and video length.
- Captions may be in any language (often Romanian). Emojis and slang are normal.
- A caption that is just "Artist - Song title" on YouTube, usually a few minutes long, is a music_video.
- A short clip (under ~60 s) with the artist's own audio and a song-title or lyric-like caption is usually a studio_snippet (a preview of their song) unless the caption says otherwise.
- Use "other" only when the data really doesn't tell. Don't guess wildly: confidence "low" when unsure.
- Never invent formats outside the list.`;

const vocabulary = () =>
  ["<formats>", ...Object.entries(POST_FORMATS).map(([k, d]) => `${k}: ${d}`), "</formats>"].join("\n");

/** Returns a format for every post id (model answer when valid, keyword fallback otherwise). */
export async function classifyFormatsLive(ctx: AgentCtx, posts: ClassifyPost[]): Promise<Map<string, PostFormat>> {
  const out = new Map<string, PostFormat>(posts.map((p) => [p.id, classifyPostFormat(p)]));
  if (!posts.length) return out;
  const items = posts.map((p, postIndex) => ({
    postIndex,
    platform: p.platform,
    caption: p.caption.slice(0, 400),
    hashtags: hashtagsOf(p.caption),
    sound: p.sound ?? null,
    ownAudio: isOriginalSound(p.sound, p.handle),
    durationSec: p.durationSec ?? null,
  }));
  const res = await runAgent({
    agent: "analyst.classifyFormats",
    ctx,
    schema: PostFormatClassification,
    system: SYSTEM,
    stable: [vocabulary()],
    volatile: ["<posts>", JSON.stringify(items), "</posts>", `Return exactly ${posts.length} items, postIndex 0 to ${posts.length - 1}.`].join("\n"),
    effort: "low",
    maxTokens: 1000 + posts.length * 60,
    inputSummary: { posts: posts.length },
  });
  for (const r of res.posts) {
    const post = posts[r.postIndex];
    if (!post) continue;
    // A low-confidence "other" from the model shouldn't erase a keyword hit.
    if (r.format === "other" && out.get(post.id) !== "other") continue;
    out.set(post.id, r.format);
  }
  return out;
}

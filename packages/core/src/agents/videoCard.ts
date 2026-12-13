import { VideoCard } from "../contracts";
import { POST_FORMATS } from "../rules/postFormat";
import { runAgent } from "./client";
import { PREAMBLE } from "./prompts";
import type { AgentCtx } from "./types";

const VIDEO_CARD = `${PREAMBLE}

ROLE: Analyst, video reader. You get frames of one of the artist's own posts (the first frame is from the first second, the hook), its caption, its numbers and, when available, what is said in it. Describe what actually happens in the video, so the marketing manager can learn from it. Rules 3 and 5 don't apply: you describe, you don't recommend.

Rules:
- format: the ONE format key that best describes the video itself, from the list. Judge by what you see and hear, not only the caption (a caption about a concert over a video of the artist talking to camera is storytime or fan_talk).
- confidence: high when frames and words agree, low when you are guessing.
- hook: what the viewer sees and hears in the first 2 seconds (one sentence).
- whatHappens: what happens in the video, concretely (who, doing what, what is said), 1-2 sentences.
- setting: where it was filmed and how (selfie at home, phone in the crowd, studio, professional shoot).
- onScreenText: text written on the video, copied as is, or null.
- spoken: the gist of what is said or sung, in Romanian, max 25 words, or null if nothing is said or no transcript was given. If the transcript clearly contains a sung line or a memorable sentence, add ONE short verbatim quote copied exactly from the transcript, inside «». Never invent or fix words you were not given.
- songMoment: which song (or part of it) plays, only if the caption, sound name or words say it; otherwise null.
- whyItWorked: one sentence connecting what happens in the video to its numbers versus the artist's usual (given as "× usual"). For a weak post, say what is missing. Don't invent numbers.
- Write every text field in Romanian, short and plain.`;

const vocabulary = () => ["<formats>", ...Object.entries(POST_FORMATS).map(([k, d]) => `${k}: ${d}`), "</formats>"].join("\n");

export type VideoCardInput = {
  platform: string;
  caption: string;
  sound: string | null;
  views: number | null;
  multiple: number | null;
  durationSec: number | null;
  postedAt: string;
  transcript: string | null;
  framePaths: string[];
};

export async function readVideo(ctx: AgentCtx, input: VideoCardInput): Promise<VideoCard> {
  const facts = {
    platform: input.platform,
    postedAt: input.postedAt.slice(0, 10),
    views: input.views,
    timesUsual: input.multiple,
    durationSec: input.durationSec,
    sound: input.sound,
    caption: input.caption.slice(0, 600),
  };
  return runAgent({
    agent: "analyst.videoCard",
    ctx,
    schema: VideoCard,
    system: VIDEO_CARD,
    stable: [vocabulary()],
    volatile: [
      input.framePaths.length ? `The ${input.framePaths.length} image(s) above are frames of the video in order; the first is from its first second.` : "No frames: judge from the text only and use confidence low.",
      "<post>",
      JSON.stringify(facts, null, 1),
      "</post>",
      input.transcript ? `<spoken>\n${input.transcript.slice(0, 2500)}\n</spoken>` : "<spoken>No transcript available.</spoken>",
    ].join("\n"),
    images: input.framePaths,
    effort: "low",
    maxTokens: 2000,
    inputSummary: { platform: input.platform, frames: input.framePaths.length, transcript: !!input.transcript },
  });
}

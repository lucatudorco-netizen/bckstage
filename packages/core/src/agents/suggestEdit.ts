import { z } from "zod";
import type { VideoCard } from "../contracts";
import { runAgent } from "./client";
import { PREAMBLE } from "./prompts";
import type { AgentCtx } from "./types";

export const EditSuggestion = z.object({
  trimStart: z.number(),
  trimEnd: z.number(),
  trimReason: z.string(),
  centerX: z.number().describe("Horizontal position of the artist in the frames of the trimmed part, 0 = left edge, 1 = right edge"),
  cropReason: z.string(),
  text: z.string().describe("On-screen text, Romanian, max 40 characters, or empty string for none"),
  position: z.enum(["top", "center", "bottom"]),
  preset: z.enum(["clean", "bold", "subtitle"]),
  textReason: z.string(),
});
export type EditSuggestion = z.infer<typeof EditSuggestion>;

const SUGGEST_EDIT = `${PREAMBLE}

ROLE: Video editor. The artist opens one of her own videos in the editor to make a vertical 9:16 clip. You prepare the edit so she only adjusts: where to cut, where to center the 9:16 frame, what text to put on it.

Rules:
- trimStart/trimEnd: the best 8 to 15 seconds, inside the video. Start on something strong (a sung line, the crowd, a look to camera), use the transcript times so you don't cut in the middle of a line, avoid black frames and title cards.
- centerX: where the artist is horizontally in the frames of that part (0 = left edge, 1 = right edge). Look at the frames near the trim. If she moves, take where she is most of the time. For an already vertical video, 0.5.
- text: short on-screen text in her voice (lowercase, plain, like her captions), max 40 characters. If an idea is given, use its hook; otherwise a line about what happens. A lyric is quoted only exactly as in the transcript. Empty string if text would hurt the video.
- position: where the text does not cover her face or the action, judging by the frames (top if her face is low, bottom if her face is high, center only over an empty area).
- preset: "bold" for a short hook (max 4 words), "clean" for a sentence, "subtitle" for a quoted lyric.
- trimReason, cropReason, textReason: one short sentence each, Romanian, e.g. "0:42–0:53: refrenul, cu publicul care cântă".`;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export async function suggestEdit(
  ctx: AgentCtx,
  input: {
    title: string | null;
    durationSec: number;
    vertical: boolean;
    card: VideoCard | null;
    transcript: string | null;
    energy: string | null;
    frames: { at: number; path: string }[];
    idea: { title: string; script: string | null; hook: string | null } | null;
  },
): Promise<EditSuggestion> {
  return runAgent({
    agent: "editor.suggestEdit",
    ctx,
    schema: EditSuggestion,
    system: SUGGEST_EDIT,
    stable: [
      [
        `<video duration="${input.durationSec.toFixed(1)}s" orientation="${input.vertical ? "vertical" : "horizontal 16:9"}">`,
        `title: ${input.title ?? "?"}`,
        input.card ? `card: hook: ${input.card.hook} | what happens: ${input.card.whatHappens} | song moment: ${input.card.songMoment ?? "-"}` : "card: none",
        input.transcript ? `transcript (m:ss):\n${input.transcript.slice(0, 2500)}` : "transcript: none",
        input.energy ? `energy per second from 0:00 (0 silence .. 9 loudest), rows of 30:\n${input.energy}` : "energy: no sound",
        `frames at: ${input.frames.map((f) => mmss(f.at)).join(", ")}`,
        "</video>",
      ].join("\n"),
    ],
    volatile: [
      `The ${input.frames.length} images above are frames of the video at the times listed.`,
      input.idea ? `<idea>${JSON.stringify(input.idea)}</idea>` : "<idea>none: the clip stays in the gallery</idea>",
    ].join("\n"),
    images: input.frames.map((f) => f.path),
    effort: "low",
    maxTokens: 1500,
    inputSummary: { title: input.title, frames: input.frames.length, idea: input.idea?.title ?? null },
  });
}

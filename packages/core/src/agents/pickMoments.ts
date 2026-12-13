import { z } from "zod";
import type { VideoCard } from "../contracts";
import { runAgent } from "./client";
import { PREAMBLE } from "./prompts";
import type { AgentCtx } from "./types";

export const PickedMoments = z.object({
  moments: z
    .array(
      z.object({
        clip: z.string().describe("Clip letter: A, B, C..."),
        start: z.number(),
        end: z.number(),
        centerX: z.number().describe("Where the artist is horizontally in the frame during this moment, 0 = left, 1 = right; 0.5 if unsure"),
        reason: z.string(),
      }),
    )
    .min(1)
    .max(8),
  variants: z
    .array(
      z.object({
        title: z.string(),
        momentIndexes: z.array(z.number().int()).min(1).max(3),
        hook: z.string(),
        why: z.string(),
        sound: z.enum(["original", "song"]),
      }),
    )
    .min(1)
    .max(3),
});
export type PickedMoments = z.infer<typeof PickedMoments>;

const PICK_MOMENTS = `${PREAMBLE}

ROLE: Video editor. You cut short vertical clips (TikTok, Reels, Shorts) out of the artist's OWN existing videos. You never ask for new footage. For each clip you get: what it is (title, label, video card), a timed transcript, the sound energy per second (0 = silence, 9 = loudest moment of that clip), the scene cuts and frames with their time. Pick the best moments and propose variants.

Rules for moments:
- 3 to 8 moments in total, each used by at least one variant (don't list moments you discard). Each moment is 3 to 12 seconds, inside the clip (0 <= start < end <= duration).
- Start on something strong: a sung line, the crowd, a visual change, a look to camera. Use the transcript times so a moment does not start or end in the middle of a sung line or a word.
- Avoid black frames, fades, title cards and logos (look at the frames and the scene cuts), and the first and last second of a file unless something happens there.
- Prefer what the artist's audience reacts to: the chorus, the crowd singing, close-ups with emotion, the hook of the video.
- centerX: where the artist (or the main subject) is horizontally in the frames near that time. Matters for wide 16:9 videos that are cropped to vertical.
- reason: in Romanian, starts with the time range in the clip as m:ss–m:ss, then what happens, e.g. "0:42–0:51: publicul cântă refrenul, cel mai mult zgomot din sală". A lyric quote is copied exactly from the transcript, inside «», or not quoted at all. Never invent words, places or numbers.

Rules for variants:
- Give the number of variants asked. Each variant uses 1 to 3 moments, in play order, total 8 to 15 seconds. Variants must differ (other moments, other order or other idea), e.g. one single strong moment, one montage of 2-3 moments.
- hook: what the viewer sees and hears in the first 2 seconds of the variant (one sentence, Romanian).
- title: short, Romanian, says what the variant is (e.g. "Refrenul cu publicul", "Montaj: scenă + culise").
- why: one sentence, Romanian: why this variant fits the brief and the artist.
- sound: "original" keeps the sound of the moments. "song" puts the chosen song of the artist over the clip; use it only if a song is given in <sound>, and keep "original" when the original sound is the point (the crowd singing, her talking).
- Never suggest trend sounds or anybody else's music.`;

export type MomentClip = {
  letter: string;
  title: string | null;
  label: string | null;
  durationSec: number;
  card: VideoCard | null;
  transcript: string | null;
  energy: string | null;
  sceneCuts: number[];
  frames: { at: number }[];
};

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export async function pickMoments(
  ctx: AgentCtx,
  input: { clips: MomentClip[]; framePaths: string[]; brief: string | null; song: string | null; songMode: "original" | "song"; variants: number },
): Promise<PickedMoments> {
  const clipText = input.clips
    .map((c) =>
      [
        `<clip letter="${c.letter}" duration="${c.durationSec.toFixed(1)}s">`,
        `title: ${c.title ?? "?"} | label: ${c.label ?? "?"}`,
        c.card ? `card: hook: ${c.card.hook} | what happens: ${c.card.whatHappens} | setting: ${c.card.setting} | song moment: ${c.card.songMoment ?? "-"}` : "card: none",
        c.transcript ? `transcript (m:ss):\n${c.transcript.slice(0, 2500)}` : "transcript: none",
        c.energy ? `energy per second from 0:00 (one digit per second, in rows of 30):\n${c.energy}` : "energy: no sound",
        `scene cuts at: ${c.sceneCuts.length ? c.sceneCuts.slice(0, 60).map(mmss).join(", ") : "none found"}`,
        `frames of this clip at: ${c.frames.map((f) => mmss(f.at)).join(", ")}`,
        "</clip>",
      ].join("\n"),
    )
    .join("\n\n");
  return runAgent({
    agent: "editor.pickMoments",
    ctx,
    schema: PickedMoments,
    system: PICK_MOMENTS,
    stable: [clipText],
    volatile: [
      `The ${input.framePaths.length} images above are frames of the clips, in clip order (A first), each clip's frames at the times listed in its <clip>.`,
      `<brief>${input.brief?.slice(0, 800) || "Clip nou din video-urile existente ale artistei, pentru TikTok și Reels."}</brief>`,
      input.songMode === "song" && input.song ? `<sound>The artist chose her song «${input.song}» as sound. Use sound "song" for at least one variant.</sound>` : "<sound>Original sound only: every variant uses sound \"original\".</sound>",
      `Give ${input.variants} variants.`,
    ].join("\n"),
    images: input.framePaths,
    effort: "medium",
    maxTokens: 4000,
    inputSummary: { clips: input.clips.length, frames: input.framePaths.length, brief: !!input.brief, song: input.song },
  });
}

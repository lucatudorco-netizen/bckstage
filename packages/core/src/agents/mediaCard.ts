import { z } from "zod";
import { VideoCard } from "../contracts";
import { POST_FORMATS } from "../rules/postFormat";
import { runAgent } from "./client";
import { PREAMBLE } from "./prompts";
import type { AgentCtx } from "./types";

/** A gallery clip read by the AI: the video card plus how the gallery should name it. */
export const MediaCard = VideoCard.extend({
  title: z.string(),
  label: z.string(),
  song: z.string().nullable(),
});
export type MediaCard = z.infer<typeof MediaCard>;

const MEDIA_CARD = `${PREAMBLE}

ROLE: Analyst, gallery reader. You get frames of one video file from the artist's own gallery (a copy of one of her posts or a file she uploaded), the title it was saved with, the caption of the post it comes from (if any), its numbers and, when available, a timed transcript. Describe what is in the file so the artist recognises it at a glance and the editor can cut it later. Rules 3 and 5 don't apply: you describe, you don't recommend.

Rules:
- format, confidence, hook, whatHappens, setting, onScreenText, spoken, songMoment, whyItWorked: as for a video card. Judge by what you see and hear. whyItWorked: if there are no numbers, say what makes the clip usable (e.g. "publicul cântă tare refrenul") without inventing numbers.
- spoken: if the transcript clearly contains a sung line or a memorable sentence, add ONE short verbatim quote copied exactly from the transcript, inside «». Never invent or fix words.
- song: the exact title of the artist's song that plays or is sung, ONLY if it is in <knownSongs> and the title, caption, transcript or frames say it. Otherwise null.
- title: how the gallery names the file, max 40 characters, "<song or subject> · <what kind of video>". Examples: "5 minute · videoclip oficial", "5 minute · live la Expirat", "proastă · acustic acasă", "Culise · lansarea EP-ului". Use the song title as written in <knownSongs>, lowercase as she writes it. A place goes in only if the title, caption or frames say it.
- label: a short tag of 2 parts joined by " · ", max 28 characters: kind + place or mood. Examples: "Live · Expirat", "Acustic · acasă", "Videoclip · oficial", "Culise · studio", "Vorbește · cameră". Only facts you have.
- Write every text field in Romanian, short and plain.`;

const vocabulary = () => ["<formats>", ...Object.entries(POST_FORMATS).map(([k, d]) => `${k}: ${d}`), "</formats>"].join("\n");

export type MediaCardInput = {
  savedTitle: string | null;
  platform: string | null;
  caption: string | null;
  views: number | null;
  postedAt: string | null;
  durationSec: number | null;
  transcript: string | null;
  knownSongs: string[];
  framePaths: string[];
};

export async function readMedia(ctx: AgentCtx, input: MediaCardInput): Promise<MediaCard> {
  const facts = {
    savedTitle: input.savedTitle,
    platform: input.platform,
    postedAt: input.postedAt?.slice(0, 10) ?? null,
    views: input.views,
    durationSec: input.durationSec != null ? Math.round(input.durationSec) : null,
    caption: input.caption?.slice(0, 600) ?? null,
  };
  return runAgent({
    agent: "analyst.mediaCard",
    ctx,
    schema: MediaCard,
    system: MEDIA_CARD,
    stable: [vocabulary()],
    volatile: [
      input.framePaths.length ? `The ${input.framePaths.length} image(s) above are frames of the file in order; the first is from its first second.` : "No frames: judge from the text only and use confidence low.",
      `<knownSongs>${input.knownSongs.join(" | ") || "none"}</knownSongs>`,
      "<file>",
      JSON.stringify(facts, null, 1),
      "</file>",
      input.transcript ? `<spoken>\n${input.transcript.slice(0, 3000)}\n</spoken>` : "<spoken>No transcript available.</spoken>",
    ].join("\n"),
    images: input.framePaths,
    effort: "low",
    maxTokens: 2000,
    inputSummary: { savedTitle: input.savedTitle, frames: input.framePaths.length, transcript: !!input.transcript },
  });
}

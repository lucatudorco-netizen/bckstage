import { z } from "zod";
import { runAgent } from "./client";
import { PREAMBLE } from "./prompts";
import type { AgentCtx } from "./types";

export const ChosenClips = z.object({
  clips: z
    .array(z.object({ index: z.number().int(), reason: z.string() }))
    .min(1)
    .max(3),
  sound: z.enum(["original", "song"]),
  songIndex: z.number().int().nullable(),
});
export type ChosenClips = z.infer<typeof ChosenClips>;

const CHOOSE_CLIPS = `${PREAMBLE}

ROLE: Video editor. A post idea from the artist's approved plan needs a video. The artist does not film anything new: you pick 1 to 3 clips from her gallery (her own existing videos) that fit the idea best. Then a cutter picks the moments.

Rules:
- Pick by what actually happens in the clip (its card), not only by the title. The idea's format and script say what the viewer should see: a live idea needs live footage, a story idea needs her talking, etc.
- 1 clip when one clip clearly carries the idea; 2-3 when a montage fits (e.g. stage + crowd + backstage).
- reason: one sentence in Romanian, says why this clip fits this idea, naming what is in the clip (e.g. "Live-ul de la Expirat: publicul cântă refrenul din «5 minute», exact ce cere ideea."). Quote lyrics only exactly as given, inside «».
- sound: "song" only when the idea is about one of her songs that is in <songs> and the picked clips don't already carry that song's sound clearly (e.g. backstage or talking footage). Then songIndex is that song's index. Otherwise "original" and songIndex null.
- Never pick anything that isn't in the list.`;

export type GalleryClip = { index: number; title: string | null; label: string | null; durationSec: number | null; views: number | null; card: string | null };

export async function chooseClips(
  ctx: AgentCtx,
  input: { idea: { title: string; script: string | null; format: string | null; why: string | null; platforms: string[] }; gallery: GalleryClip[]; songs: { index: number; song: string }[] },
): Promise<ChosenClips> {
  const galleryText = [
    "<gallery>",
    ...input.gallery.map((g) =>
      JSON.stringify({ index: g.index, title: g.title, label: g.label, durationSec: g.durationSec != null ? Math.round(g.durationSec) : null, views: g.views, card: g.card }),
    ),
    "</gallery>",
    "<songs>",
    ...input.songs.map((s) => JSON.stringify(s)),
    "</songs>",
  ].join("\n");
  return runAgent({
    agent: "editor.chooseClips",
    ctx,
    schema: ChosenClips,
    system: CHOOSE_CLIPS,
    stable: [galleryText],
    volatile: ["<idea>", JSON.stringify(input.idea, null, 1), "</idea>"].join("\n"),
    effort: "low",
    maxTokens: 1500,
    inputSummary: { idea: input.idea.title, gallery: input.gallery.length },
  });
}

import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { isLive } from "../config";
import type { RefreshSound } from "../contracts";
import { chooseClips } from "../agents/chooseClips";
import { tidySentence } from "../agents/shared";
import { db } from "../db/client";
import { media, plannedPosts, posts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { listSongs } from "../services/archive";
import { runRefreshV2 } from "./refreshV2";

type Input = { artistId: string; plannedPostId: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ");

/** Without the AI: the clip whose title, label and card share the most words with the idea, then the most viewed. */
function fallbackChoice(idea: string, gallery: { id: string; text: string; views: number }[]) {
  const words = new Set(norm(idea).split(" ").filter((w) => w.length > 3));
  const scored = gallery
    .map((g) => ({ ...g, score: norm(g.text).split(" ").filter((w) => words.has(w)).length }))
    .sort((a, b) => b.score - a.score || b.views - a.views);
  return scored.slice(0, 1).map((g) => ({ mediaId: g.id, reason: "Are cele mai multe lucruri în comun cu ideea și cele mai multe vizualizări." }));
}

/** "Fă clipul": picks the gallery clips that fit an idea, cuts 2-3 variants and suggests the first one. */
export async function clipMake(job: JobRun) {
  const { artistId, plannedPostId } = job.input<Input>();
  const [post] = await db.select().from(plannedPosts).where(and(eq(plannedPosts.id, plannedPostId), eq(plannedPosts.artistId, artistId)));
  if (!post) throw new JobFailure("not_found", "Nu găsesc postarea.");

  const choice = await job.step("choose", async () => {
    const rows = await db
      .select({ m: media, views: posts.views })
      .from(media)
      .leftJoin(posts, eq(posts.id, media.postId))
      .where(and(eq(media.artistId, artistId), inArray(media.kind, ["archive", "raw"]), isNotNull(media.videoCard)));
    if (!rows.length) throw new JobFailure("gallery_empty", "Galeria e goală. Importă video-urile tale întâi.");
    const songs = (await listSongs(artistId)).items;
    const ideaText = [post.title, post.script, post.format].filter(Boolean).join(" · ");

    let sources: { mediaId: string; reason: string }[] = [];
    let sound: RefreshSound | null = null;
    if (isLive("anthropic")) {
      try {
        const picked = await chooseClips(
          { artistId },
          {
            idea: { title: post.title, script: post.script || null, format: post.format || null, why: post.why || null, platforms: post.platforms },
            gallery: rows.map((r, index) => ({
              index,
              title: r.m.title,
              label: r.m.label,
              durationSec: r.m.durationSec,
              views: r.views,
              card: r.m.videoCard ? `${r.m.videoCard.whatHappens} ${r.m.videoCard.songMoment ?? ""}`.trim() : null,
            })),
            songs: songs.map((s, index) => ({ index, song: s.song })),
          },
        );
        sources = picked.clips
          .filter((c) => rows[c.index])
          .map((c) => ({ mediaId: rows[c.index]!.m.id, reason: tidySentence(c.reason) }))
          .filter((c, i, all) => all.findIndex((x) => x.mediaId === c.mediaId) === i);
        const song = picked.sound === "song" && picked.songIndex != null ? songs[picked.songIndex] : undefined;
        if (song) sound = { mode: "song", mediaId: song.mediaId };
      } catch (err) {
        console.warn(`[clip.make] chooseClips failed: ${(err as Error).message.slice(0, 200)}`);
      }
    }
    if (!sources.length) {
      sources = fallbackChoice(
        ideaText,
        rows.map((r) => ({ id: r.m.id, text: [r.m.title, r.m.label, r.m.videoCard?.whatHappens].filter(Boolean).join(" "), views: r.views ?? 0 })),
      );
    }
    await db.update(plannedPosts).set({ suggestedSources: sources }).where(eq(plannedPosts.id, post.id));
    const names = rows.filter((r) => sources.some((s) => s.mediaId === r.m.id)).map((r) => r.m.title ?? "clip");
    await job.setLabel("choose", `Am ales ${names.length === 1 ? `„${names[0]}”` : `${names.length} clipuri`}`);
    return { sources, sound };
  });
  if (!choice) throw new JobFailure("no_choice", "N-am putut alege clipurile. Încearcă din nou.");

  const brief = [`Idee din plan: ${post.title}`, post.script ? `Script: ${post.script}` : null, post.format ? `Format: ${post.format}` : null, post.why ? `De ce: ${post.why}` : null]
    .filter(Boolean)
    .join("\n");
  const result = await runRefreshV2(
    job,
    { artistId, mediaIds: choice.sources.map((s) => s.mediaId), brief, sound: choice.sound, plannedPostId: post.id, count: 3 },
    { pick: "moments", render: "render" },
  );
  await job.done({ ...result, sources: choice.sources, plannedPostId: post.id });
}

/** caption.generate: keyframes (ffmpeg) → caption in the artist's voice → critic (one retry). */
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { agents } from "../agents";
import { db } from "../db/client";
import { plannedPosts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { mediaFile } from "../services/media";
import { extractFrames } from "../video";
import { latestPersonaRow } from "./common";

export async function captionGenerate(job: JobRun) {
  const { plannedPostId, mediaId } = job.input<{ plannedPostId: string; mediaId: string }>();
  const artistId = job.row.artistId!;
  const [post] = await db.select().from(plannedPosts).where(eq(plannedPosts.id, plannedPostId));
  if (!post) throw new JobFailure("no_post", "N-am găsit postarea.");
  const persona = await latestPersonaRow(artistId);
  if (!persona) throw new JobFailure("no_persona", "Termină întâi profilul de artist.");
  const ctx = { artistId, timelineId: post.timelineId };
  const tmp = await mkdtemp(path.join(os.tmpdir(), "bck-frames-"));
  try {
    const frames = await job.step("frames", async () => {
      const file = await mediaFile(artistId, mediaId);
      if (!file.mime.startsWith("video/")) return [file.abs];
      return extractFrames(file.abs, tmp, 4);
    });
    const input = {
      persona: persona.sheet,
      post: { title: post.title, script: post.script, format: post.format, platforms: post.platforms, caption: post.caption },
      framePaths: frames ?? [],
    };
    let caption = await job.step("caption", () => agents.caption(ctx, input));
    if (!caption) throw new JobFailure("no_caption", "N-am putut scrie caption-ul. Încearcă din nou.");
    await job.step("critic", async () => {
      const verdict = (await agents.critiqueCaption(ctx, { persona: persona.sheet, caption: caption! })).verdicts[0];
      if (verdict?.verdict === "reject") {
        caption = await agents.caption(ctx, { ...input, post: { ...input.post, caption: `${input.post.caption}\n(Fix: ${verdict.fix ?? verdict.reason})` } });
      }
    });
    await db.update(plannedPosts).set({ caption: caption.caption, hashtags: caption.hashtags }).where(eq(plannedPosts.id, plannedPostId));
    await job.done({ caption: caption.caption, hashtags: caption.hashtags });
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/** video.edit: auto shorts (3–5 vertical clips) or trim/crop/text, all local ffmpeg. */
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import { editJobs, media, plannedPosts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { mediaFile, prepareUpload } from "../services/media";
import { pickShortSegments, probe, renderVertical, type TextOverlay } from "../video";

type EditInput =
  | { mode: "shorts"; mediaId: string }
  | {
      mode: "edit";
      mediaId: string;
      trim: { start: number; end: number };
      crop: { x: number };
      text?: TextOverlay;
      plannedPostId?: string;
    };

async function saveOutput(args: { artistId: string; id: string; rel: string; abs: string; kind: "short" | "edited"; parentId: string; plannedPostId: string | null }) {
  const meta = await probe(args.abs);
  await db.insert(media).values({
    id: args.id,
    artistId: args.artistId,
    plannedPostId: args.plannedPostId,
    kind: args.kind,
    path: args.rel,
    mime: "video/mp4",
    durationSec: meta.durationSec,
    width: meta.width,
    height: meta.height,
    parentMediaId: args.parentId,
  });
}

export async function videoEdit(job: JobRun) {
  const input = job.input<EditInput>();
  const artistId = job.row.artistId!;
  const source = await mediaFile(artistId, input.mediaId);
  if (!source.mime.startsWith("video/")) throw new JobFailure("not_video", "Unealta asta are nevoie de un video.");
  const [record] = await db
    .insert(editJobs)
    .values({ mediaId: input.mediaId, type: input.mode === "shorts" ? "auto_shorts" : "trim_crop_text", params: input, status: "running", jobId: job.id })
    .returning({ id: editJobs.id });

  try {
    let outputIds: string[] = [];
    if (input.mode === "shorts") {
      const segments = await job.step("prepare", () => pickShortSegments(source.abs, { min: 15, max: 30, count: 4 }));
      if (!segments?.length) throw new JobFailure("no_segments", "Video-ul e prea scurt pentru Shorts.");
      await job.setLabel("render", `Tai ${segments.length} clipuri verticale`);
      await job.step("render", async () => {
        for (const seg of segments) {
          const out = await prepareUpload(artistId, "video/mp4");
          await renderVertical(source.abs, out.abs, { start: seg.start, end: seg.end, cropX: 0.5 });
          await saveOutput({ artistId, ...out, kind: "short", parentId: input.mediaId, plannedPostId: null });
          outputIds.push(out.id);
        }
      });
      await job.step("save", async () => undefined);
      await db.update(editJobs).set({ status: "done", outputMediaIds: outputIds }).where(eq(editJobs.id, record!.id));
      await job.done({ mediaIds: outputIds });
      return;
    }

    const out = await job.step("prepare", () => prepareUpload(artistId, "video/mp4"));
    await job.step("render", () =>
      renderVertical(source.abs, out!.abs, { start: input.trim.start, end: input.trim.end, cropX: input.crop.x, text: input.text }),
    );
    await job.step("save", async () => {
      await saveOutput({ artistId, ...out!, kind: "edited", parentId: input.mediaId, plannedPostId: input.plannedPostId ?? null });
      if (input.plannedPostId) {
        // The edited version replaces the raw one on the post; an approved post becomes media_ready.
        await db
          .update(media)
          .set({ plannedPostId: null })
          .where(and(eq(media.plannedPostId, input.plannedPostId), eq(media.id, input.mediaId)));
        await db
          .update(plannedPosts)
          .set({ status: "media_ready" })
          .where(and(eq(plannedPosts.id, input.plannedPostId), eq(plannedPosts.status, "approved")));
      }
    });
    outputIds = [out!.id];
    await db.update(editJobs).set({ status: "done", outputMediaIds: outputIds }).where(eq(editJobs.id, record!.id));
    await job.done({ mediaId: out!.id, file: path.basename(out!.rel) });
  } catch (err) {
    await db.update(editJobs).set({ status: "failed", error: (err as Error).message }).where(eq(editJobs.id, record!.id));
    throw err;
  }
}

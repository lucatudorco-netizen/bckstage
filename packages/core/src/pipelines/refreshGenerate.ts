/**
 * refresh.generate (Content refresh): new 9:16 clips cut from the artist's archive.
 * Each clip joins the strongest moment of one archive video with the strongest
 * moment of another (or two moments of the same one when there's only one).
 * Local ffmpeg only.
 */
import { unlink, writeFile } from "node:fs/promises";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/client";
import { archiveItems, media, plannedPosts } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { mediaFile, prepareUpload } from "../services/media";
import { pickShortSegmentsDetailed, probe, renderVertical, type ScoredSegment } from "../video";
import { FFMPEG, run } from "../video/run";

type Input = { artistId: string; archiveItemIds: string[]; count: number; plannedPostId: string | null };
type Moment = ScoredSegment & { itemId: string; title: string; abs: string };

const short = (t: string) => (t.length > 40 ? `${t.slice(0, 37)}…` : t);

async function concat(parts: string[], out: string) {
  const list = `${out}.txt`;
  await writeFile(list, parts.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n"));
  try {
    await run(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", out], { timeoutMs: 5 * 60_000 });
  } finally {
    await unlink(list).catch(() => {});
  }
}

export async function refreshGenerate(job: JobRun) {
  const input = job.input<Input>();
  const artistId = input.artistId ?? job.row.artistId!;
  const items = await db
    .select()
    .from(archiveItems)
    .where(and(eq(archiveItems.artistId, artistId), eq(archiveItems.status, "ready"), inArray(archiveItems.id, input.archiveItemIds)));
  if (!items.length) throw new JobFailure("archive_empty", "Arhiva e goală. Importă video-urile tale sau încarcă un clip live.");
  const count = Math.max(1, Math.min(5, input.count));

  // 1. Best moments per archive video (6–10 s each), strongest first.
  const byItem = await job.step("pick", async () => {
    const out: Moment[][] = [];
    for (const item of items) {
      if (!item.mediaId) continue;
      const file = await mediaFile(artistId, item.mediaId);
      const segs = await pickShortSegmentsDetailed(file.abs, { min: 6, max: 10, count: Math.min(5, count + 1) });
      out.push(segs.sort((a, b) => b.score - a.score).map((s) => ({ ...s, itemId: item.id, title: item.title, abs: file.abs })));
    }
    return out.filter((m) => m.length);
  });
  if (!byItem?.length) throw new JobFailure("no_moments", "N-am găsit momente bune în video-urile astea. Încearcă clipuri mai lungi.");

  // 2. Pair moments: clip i = moment i of video A + moment i of video B (rotating through the videos).
  const outputIds: string[] = [];
  await job.setLabel("render", `Tai ${count === 1 ? "un clip vertical nou" : `${count} clipuri verticale noi`}`);
  await job.step("render", async () => {
    for (let i = 0; i < count; i++) {
      const a = byItem[i % byItem.length]!;
      const b = byItem[(i + 1) % byItem.length]!;
      const first = a[Math.floor(i / byItem.length) % a.length]!;
      const second = byItem.length > 1 ? b[Math.floor(i / byItem.length) % b.length]! : (a[(i + 1) % a.length] ?? first);
      const pieces = first === second ? [first] : [first, second];
      const parts: string[] = [];
      try {
        for (const m of pieces) {
          const tmp = await prepareUpload(artistId, "video/mp4");
          await renderVertical(m.abs, tmp.abs, { start: m.start, end: m.end, cropX: 0.5 });
          parts.push(tmp.abs);
        }
        const out = await prepareUpload(artistId, "video/mp4");
        if (parts.length === 1) await run(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", "-i", parts[0]!, "-c", "copy", out.abs]);
        else await concat(parts, out.abs);
        const meta = await probe(out.abs);
        const sources = [...new Set(pieces.map((m) => m.itemId))];
        const titles = [...new Set(pieces.map((m) => short(m.title)))];
        await db.insert(media).values({
          id: out.id,
          artistId,
          kind: "refresh",
          path: out.rel,
          mime: "video/mp4",
          durationSec: meta.durationSec,
          width: meta.width,
          height: meta.height,
          parentMediaId: items.find((it) => it.id === first.itemId)?.mediaId ?? null,
          description: `Clip nou din: ${titles.join(" + ")}`,
          sourceItems: sources,
        });
        outputIds.push(out.id);
      } finally {
        for (const p of parts) await unlink(p).catch(() => {});
      }
    }
  });

  // 3. Suggest the first clip on the post it was made for (the artist still picks it).
  await job.step("save", async () => {
    if (input.plannedPostId && outputIds[0]) {
      await db.update(plannedPosts).set({ suggestedRefreshMediaId: outputIds[0] }).where(and(eq(plannedPosts.id, input.plannedPostId), eq(plannedPosts.artistId, artistId)));
    }
  });
  await job.done({ mediaIds: outputIds });
}

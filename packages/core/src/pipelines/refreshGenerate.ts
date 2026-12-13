import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import type { RefreshSound } from "../contracts";
import { db } from "../db/client";
import { archiveItems, media } from "../db/schema";
import { JobFailure, type JobRun } from "../jobs/run";
import { runRefreshV2 } from "./refreshV2";

type Input = {
  artistId: string;
  archiveItemIds?: string[];
  mediaIds?: string[];
  count: number;
  plannedPostId: string | null;
  brief?: string | null;
  sound?: RefreshSound | null;
};

const MAX_CLIPS = 5;

/** Which gallery files to cut from: the ones asked for, else the archive items' files, else her most-viewed clips. */
async function resolveMediaIds(artistId: string, input: Input): Promise<string[]> {
  if (input.mediaIds?.length) return input.mediaIds.slice(0, MAX_CLIPS);
  if (input.archiveItemIds?.length) {
    const items = await db
      .select({ mediaId: archiveItems.mediaId })
      .from(archiveItems)
      .where(and(eq(archiveItems.artistId, artistId), inArray(archiveItems.id, input.archiveItemIds), isNotNull(archiveItems.mediaId)));
    return items.map((i) => i.mediaId!).slice(0, MAX_CLIPS);
  }
  const rows = await db
    .select({ id: media.id })
    .from(media)
    .where(and(eq(media.artistId, artistId), eq(media.kind, "archive")))
    .orderBy(desc(media.createdAt))
    .limit(3);
  return rows.map((r) => r.id);
}

export async function refreshGenerate(job: JobRun) {
  const input = job.input<Input>();
  const artistId = input.artistId ?? job.row.artistId!;
  const mediaIds = await resolveMediaIds(artistId, input);
  if (!mediaIds.length) throw new JobFailure("archive_empty", "Galeria e goală. Importă video-urile tale sau încarcă un clip.");
  const result = await runRefreshV2(
    job,
    { artistId, mediaIds, brief: input.brief ?? null, sound: input.sound ?? null, plannedPostId: input.plannedPostId ?? null, count: input.count },
    { pick: "pick", render: "render" },
  );
  await job.step("save", async () => undefined);
  await job.done(result);
}

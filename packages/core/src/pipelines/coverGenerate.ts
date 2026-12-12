/** cover.generate: Claude writes 4 prompts from the rider + release + mood → Higgsfield, fal, or the local demo render. */
import { writeFile } from "node:fs/promises";
import { and, eq } from "drizzle-orm";
import { agents } from "../agents";
import { db } from "../db/client";
import { media, releases } from "../db/schema";
import { getCoverGenerators } from "../integrations";
import { JobFailure, type JobRun } from "../jobs/run";
import { prepareUpload } from "../services/media";
import { latestPersonaRow } from "./common";

/** Above this estimated price per image we don't generate (budget guard). */
const MAX_USD_PER_IMAGE = 0.1;

export async function coverGenerate(job: JobRun) {
  const { releaseId, mood } = job.input<{ releaseId: string; mood: string[] }>();
  const artistId = job.row.artistId!;
  const [release] = await db.select().from(releases).where(and(eq(releases.id, releaseId), eq(releases.artistId, artistId)));
  if (!release) throw new JobFailure("no_release", "We couldn't find this release.");
  const persona = await latestPersonaRow(artistId);

  const prompts = await job.step("brief", async () =>
    (await agents.coverPrompts({ artistId }, { persona: persona?.sheet ?? null, release: { title: release.title }, mood })).prompts.slice(0, 4),
  );
  if (!prompts?.length) throw new JobFailure("no_prompts", "We couldn't turn your mood into a brief.");

  const ids: string[] = [];
  await job.step("render", async () => {
    const generators = getCoverGenerators();
    for (const [i, prompt] of prompts.entries()) {
      let saved = false;
      for (const gen of generators) {
        try {
          const usd = await gen.estimate(prompt);
          if (usd !== null && usd > MAX_USD_PER_IMAGE) continue;
          const img = await gen.generate(prompt, { title: release.title, seed: i + 1 });
          const out = await prepareUpload(artistId, img.mime === "image/png" ? "image/png" : img.mime === "image/webp" ? "image/webp" : "image/jpeg");
          await writeFile(out.abs, img.bytes);
          await db.insert(media).values({ id: out.id, artistId, kind: "cover", path: out.rel, mime: img.mime, width: 1024, height: 1024 });
          ids.push(out.id);
          saved = true;
          break;
        } catch (err) {
          console.warn(`[cover.generate] ${gen.name} failed: ${(err as Error).message}`);
        }
      }
      if (!saved) console.warn(`[cover.generate] no generator produced cover ${i + 1}`);
    }
  });
  if (!ids.length) throw new JobFailure("no_covers", "We couldn't paint the covers. Try again in a moment.");
  await job.step("save", async () => undefined);
  await job.done({ mediaIds: ids });
}

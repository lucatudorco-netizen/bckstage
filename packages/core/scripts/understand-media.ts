// Reads original videos in an artist's gallery (title, label, song, video card, thumbnail).
//   npx tsx --env-file-if-exists=../../.env scripts/understand-media.ts <artistId> [mediaId ...] [--force]
import { inArray } from "drizzle-orm";
import { db } from "../src/db/client";
import { media } from "../src/db/schema";
import { understandGallery, understandMedia } from "../src/pipelines/mediaUnderstand";

const args = process.argv.slice(2);
const force = args.includes("--force");
const [artistId, ...ids] = args.filter((a) => a !== "--force");
if (!artistId) {
  console.error("usage: understand-media.ts <artistId> [mediaId ...] [--force]");
  process.exit(1);
}
if (ids.length) {
  await Promise.all(ids.map((id) => understandMedia(artistId, id, { force })));
  const rows = await db.select().from(media).where(inArray(media.id, ids));
  for (const r of rows) {
    console.log(JSON.stringify({ id: r.id, title: r.title, label: r.label, song: r.song, platform: r.sourcePlatform, postId: r.postId, cues: r.transcript?.length ?? 0, card: r.videoCard }));
  }
} else {
  console.log(JSON.stringify(await understandGallery(artistId, { force })));
}
process.exit(0);

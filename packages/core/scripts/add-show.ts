// Adds a show the artist announced in one of her posts (the post is its source), with its calendar moment.
//   npx tsx scripts/add-show.ts <artistId> <postId> <YYYY-MM-DD> <city> <venue>
import { and, eq } from "drizzle-orm";
import { db } from "../src/db/client";
import { posts, shows } from "../src/db/schema";
import { syncShowMoment } from "../src/services/shows";

const [artistId, postId, date, city, venue] = process.argv.slice(2);
if (!artistId || !postId || !date || !city || !venue) {
  console.error("usage: add-show.ts <artistId> <postId> <YYYY-MM-DD> <city> <venue>");
  process.exit(1);
}
const [post] = await db.select().from(posts).where(and(eq(posts.id, postId), eq(posts.artistId, artistId)));
if (!post) throw new Error("post not found for this artist");
const [existing] = await db.select().from(shows).where(and(eq(shows.artistId, artistId), eq(shows.date, date), eq(shows.venue, venue)));
const row = existing
  ? (await db.update(shows).set({ sourcePostId: post.id, city }).where(eq(shows.id, existing.id)).returning())[0]!
  : (await db.insert(shows).values({ artistId, date, city, venue, sourcePostId: post.id }).returning())[0]!;
await syncShowMoment(artistId, row);
console.log(JSON.stringify({ show: row.id, date: row.date, venue: row.venue, source: { platform: post.platform, postedAt: post.postedAt.toISOString().slice(0, 10) } }));
process.exit(0);

import { db, pool } from "../src/db/client";
import { seedDemo } from "../src/fixtures/seed";

const result = await seedDemo(db);
console.log(`[seed] Demo data loaded for ${result.today}`);
for (const [key, a] of Object.entries(result.artists)) {
  console.log(`[seed]   ${key}: ${a.posts} posts, ${a.planned} calendar items`);
}
console.log(`[seed]   label: ${result.shadowArtists} extra roster artists, ${result.trends} trends`);
await pool.end();

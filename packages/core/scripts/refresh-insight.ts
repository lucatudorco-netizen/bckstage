// Re-writes today's mascot message and recommendations for one artist (analytics.daily, insights only).
//   npx tsx scripts/refresh-insight.ts <artistId>
import { stepsFor } from "../src/jobs/definitions";
import { startJob } from "../src/services/jobs";

const [artistId] = process.argv.slice(2);
if (!artistId) {
  console.error("usage: refresh-insight.ts <artistId>");
  process.exit(1);
}
const jobId = await startJob({ type: "analytics.daily", steps: stepsFor("analytics.daily"), input: { artistId, insightsOnly: true }, artistId });
console.log(JSON.stringify({ jobId }));
process.exit(0);

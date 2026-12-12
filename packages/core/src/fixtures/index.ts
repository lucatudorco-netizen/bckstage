/**
 * Demo fixtures (P0). Everything is relative to "today" and carries source "demo".
 * The UI shows these numbers as "Simulated".
 */
import { folk } from "./folk";
import { pop } from "./pop";
import { trap } from "./trap";
import type { ArtistFixture, DemoArtistKey } from "./types";

export const demoArtists: Record<DemoArtistKey, ArtistFixture> = { trap, pop, folk };
export const DEMO_ARTIST_KEYS = ["trap", "pop", "folk"] as const satisfies readonly DemoArtistKey[];

/** Demo login users, one per artist (no password; demo sessions are created server-side). */
export const demoUserFor = (key: DemoArtistKey) => ({
  id: `demo-user-${key}`,
  email: `${key}@demo.bckstage.local`,
});

export { buildContext, generatePosts, metricSeries, plannedPostId } from "./build";
export { demoLabel, demoTrends, shadowArtists, shapeFactor } from "./label";
export type { ArtistFixture, DemoArtistKey, FixtureContext } from "./types";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { config } from "../config";
import { db } from "../db/client";
import * as schema from "../db/schema";
import { demoSession } from "./demo-plugin";
import { authOptions } from "./options";
import { createArtistForUser } from "./hooks";

/**
 * Server auth instance. baseURL is the origin the browser sees (:3000 in dev,
 * never :4000), so cookies work through the Next proxy without CORS.
 * Email + password signup creates an artist row; invites are accepted via
 * POST /api/invites/:id/accept (link-only invites have no email to match).
 */
export const auth = betterAuth({
  ...authOptions,
  baseURL: config.authUrl,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  plugins: [...authOptions.plugins, demoSession()],
  databaseHooks: {
    user: {
      create: {
        // Every new account is an artist; onboarding fills in the rest.
        after: async (user) => {
          await createArtistForUser({ id: user.id, name: user.name });
        },
      },
    },
  },
});

export type Auth = typeof auth;

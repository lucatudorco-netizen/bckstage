import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins/magic-link";
import { config } from "../config";
import { db } from "../db/client";
import * as schema from "../db/schema";
import { demoSession } from "./demo-plugin";
import { authOptions } from "./options";
import { createArtistForUser } from "./hooks";

/**
 * Server auth instance. baseURL is the origin the browser sees (:3000 in dev,
 * never :4000), so cookies work through the Next proxy without CORS.
 * Email + password (or magic link) signup creates an artist row; invites are accepted via
 * POST /api/invites/:id/accept (link-only invites have no email to match).
 */
export const auth = betterAuth({
  ...authOptions,
  baseURL: config.authUrl,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  plugins: [
    ...authOptions.plugins,
    demoSession(),
    // Magic link (B1). There is no email provider yet: in dev the link is printed
    // in the API console so you can click it; in production sign-in by link is refused.
    magicLink({
      expiresIn: 15 * 60,
      sendMagicLink: async ({ email, url }) => {
        if (config.isProduction) throw new Error("Intrarea prin email nu merge încă. Folosește parola.");
        console.info(`[auth] magic link for ${email} (dev only, no email provider): ${url}`);
      },
    }),
  ],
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

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins/magic-link";
import { config } from "../config";
import { db } from "../db/client";
import * as schema from "../db/schema";
import { demoSession } from "./demo-plugin";
import { authOptions } from "./options";
import { createArtistForUser } from "./hooks";

export const auth = betterAuth({
  ...authOptions,
  baseURL: config.authUrl,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  plugins: [
    ...authOptions.plugins,
    demoSession(),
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
        after: async (user) => {
          await createArtistForUser({ id: user.id, name: user.name });
        },
      },
    },
  },
});

export type Auth = typeof auth;

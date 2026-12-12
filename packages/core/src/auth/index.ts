import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { config } from "../config";
import { db } from "../db/client";
import * as schema from "../db/schema";
import { demoSession } from "./demo-plugin";
import { authOptions } from "./options";

/**
 * Server auth instance. baseURL is the origin the browser sees (:3000 in dev,
 * never :4000), so cookies work through the Next proxy without CORS.
 * Real signup/login/invites are B1; demo sessions work from P0.
 */
export const auth = betterAuth({
  ...authOptions,
  baseURL: config.authUrl,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  plugins: [...authOptions.plugins, demoSession()],
});

export type Auth = typeof auth;

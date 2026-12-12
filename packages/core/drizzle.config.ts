import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// The repo keeps one .env at the root.
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/bckstage",
  },
  strict: true,
  verbose: true,
});

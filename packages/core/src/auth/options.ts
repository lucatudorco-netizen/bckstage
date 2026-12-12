import type { BetterAuthOptions } from "better-auth";
import { organization } from "better-auth/plugins";

/**
 * Better Auth options shared by the real auth instance (B1) and the schema
 * generator (`pnpm --filter @bckstage/core auth:generate`).
 * Organization = record label; `seats` is its seat count (D12).
 * Change plugins here, then regenerate src/db/auth-schema.ts and run db:generate.
 */
export const authOptions = {
  appName: "Backstage",
  emailAndPassword: { enabled: true },
  plugins: [
    organization({
      schema: {
        organization: {
          additionalFields: {
            seats: { type: "number", required: false, defaultValue: 100, input: false },
          },
        },
      },
    }),
  ],
} satisfies BetterAuthOptions;

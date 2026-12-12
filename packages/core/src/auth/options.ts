import type { BetterAuthOptions } from "better-auth";
import { organization } from "better-auth/plugins";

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

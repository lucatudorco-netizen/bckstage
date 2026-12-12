import { betterAuth } from "better-auth";
import { authOptions } from "./options";

// Only used by the Better Auth CLI to generate src/db/auth-schema.ts.
// The real instance (with the database adapter) is built in B1.
export const auth = betterAuth(authOptions);

import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";

/**
 * Demo sign-in for the seeded demo users (plan/09 §6: the anonymous plugin
 * always creates a new user, so it doesn't fit). SERVER_ONLY: not reachable
 * over HTTP; only `POST /api/demo/:persona` calls it through `auth.api`.
 */
export const demoSession = () =>
  ({
    id: "demo-session",
    endpoints: {
      demoSignIn: createAuthEndpoint(
        "/demo/sign-in",
        { method: "POST", body: z.object({ userId: z.string() }), metadata: { SERVER_ONLY: true } },
        async (ctx) => {
          const user = await ctx.context.internalAdapter.findUserById(ctx.body.userId);
          if (!user) throw new APIError("NOT_FOUND", { message: "Nu găsesc contul demo. Rulează pnpm db:seed." });
          const session = await ctx.context.internalAdapter.createSession(user.id);
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ ok: true });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;

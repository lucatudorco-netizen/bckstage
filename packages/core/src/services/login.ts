/**
 * One-step login (demo-friendly): email + password. If the email is new, the
 * account is created on the spot (the signup hook creates the artist row) and
 * the artist goes to onboarding. Returns the session cookies to forward.
 */
import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";
import type { LoginRequest, LoginResponse } from "../contracts";
import { auth } from "../auth";
import { db } from "../db/client";
import { user } from "../db/schema";
import { latestPersona } from "./artist";
import { ServiceError } from "./errors";
import { resolveViewer } from "./viewer";

/** "maria.pop@x.ro" → "Maria Pop": a placeholder name the artist can change in onboarding. */
const nameFromEmail = (email: string) =>
  email
    .split("@")[0]!
    .split(/[._+-]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ") || "Artist";

async function nextScreen(userId: string) {
  const viewer = await resolveViewer(userId);
  if (viewer?.adminOrgId) return "/label";
  if (viewer?.artistId && (await latestPersona(viewer.artistId))) return "/home";
  return "/onboarding/connect";
}

/** Better Auth's signup errors are English: the user reads a Romanian one. */
function signupMessage(raw: string | undefined): string {
  const m = raw ?? "";
  if (/password.*short/i.test(m)) return "Parola e prea scurtă.";
  if (/password.*long/i.test(m)) return "Parola e prea lungă.";
  if (/exist/i.test(m)) return "Există deja un cont cu emailul ăsta.";
  if (/email/i.test(m)) return "Emailul nu pare corect.";
  return "N-am putut face contul.";
}

export async function emailLogin(body: LoginRequest): Promise<{ headers: Headers; response: LoginResponse }> {
  const email = body.email.trim().toLowerCase();
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  try {
    if (existing) {
      const { headers } = await auth.api.signInEmail({ body: { email, password: body.password }, returnHeaders: true });
      return { headers, response: { created: false, redirectTo: await nextScreen(existing.id) } };
    }
    const { headers, response } = await auth.api.signUpEmail({
      body: { email, password: body.password, name: nameFromEmail(email) },
      returnHeaders: true,
    });
    return { headers, response: { created: true, redirectTo: await nextScreen(response.user.id) } };
  } catch (err) {
    if (err instanceof APIError) {
      if (existing) throw new ServiceError(401, "wrong_password", "Parola nu se potrivește cu emailul.");
      throw new ServiceError(400, "signup_failed", signupMessage(err.message));
    }
    throw err;
  }
}

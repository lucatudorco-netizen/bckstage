"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button, LargeTitle, NavBar, Screen, useToast } from "@/components/app";
import { api, ApiError } from "@/lib/api-client";
import { authCopy, inviteCopy, welcomeCopy } from "./copy";
import { DemoSheet } from "./DemoSheet";
import { Field, FieldGroup, FormMessage } from "./Field";

type Mode = "signup" | "login";

const FORM_ID = "auth-form";

/**
 * Email + password. Sign up goes through Better Auth (`/api/auth/sign-up/email`).
 * Log in goes through `POST /api/login`, which also creates the account when the
 * email is new (demo: email + password is enough). Same-origin, so the session
 * cookie just works. With an `invite`, the label seat is accepted right after.
 */
export function AuthForm({ mode, invite, next }: { mode: Mode; invite?: string | null; next?: string | null }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  const isSignup = mode === "signup";
  const canSubmit = email.includes("@") && password.length >= 8 && (!isSignup || name.trim().length > 0);
  const query = invite ? `?invite=${encodeURIComponent(invite)}` : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    const result = await callAuth(mode, { name: name.trim(), email: email.trim(), password });
    if (result.kind === "unavailable") setUnavailable(true);
    else if (result.kind === "error") setError(result.message);
    else {
      qc.clear();
      const joined = invite ? await joinLabel(invite) : null;
      if (joined?.kind === "error") toast({ text: inviteCopy.acceptFailed(joined.message) });
      router.replace(joined?.kind === "ok" ? joined.redirectTo : resumeOr(next, result.redirectTo ?? (await nextRoute(mode))));
      return;
    }
    setBusy(false);
  }

  return (
    <Screen
      bottom={
        <div className="flex flex-col gap-1">
          <Button type="submit" form={FORM_ID} disabled={!canSubmit || busy} aria-busy={busy}>
            {busy ? <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-bg/25 border-t-bg" /> : null}
            {isSignup ? authCopy.signupAction : authCopy.loginAction}
          </Button>
          <button type="button" onClick={() => setDemoOpen(true)} className="flex min-h-11 items-center justify-center text-subhead text-muted active:text-fg">
            {authCopy.orDemo}
          </button>
        </div>
      }
    >
      <NavBar back="/" />
      <LargeTitle title={isSignup ? authCopy.signupTitle : authCopy.loginTitle} subtitle={isSignup ? authCopy.signupSub : authCopy.loginSub} />

      <form id={FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-3 pt-4">
        <FieldGroup footer={isSignup ? authCopy.passwordHint : authCopy.loginHint}>
          {isSignup ? (
            <Field label={authCopy.name} name="name" type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={name} onChange={(e) => setName(e.target.value)} />
          ) : null}
          <Field
            label={authCopy.email}
            name="email"
            type="email"
            inputMode="email"
            autoComplete={isSignup ? "email" : "username"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            label={authCopy.password}
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={8}
            enterKeyHint="go"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FieldGroup>
        {error ? <FormMessage>{error}</FormMessage> : null}
        {unavailable ? (
          <div role="alert" className="flex flex-col gap-3 rounded-card bg-card p-4">
            <p className="text-subhead text-muted">{authCopy.unavailable}</p>
            <Button variant="secondary" size="md" onClick={() => setDemoOpen(true)}>
              {welcomeCopy.demo}
            </Button>
          </div>
        ) : null}
        {/* Hidden submit so the keyboard's Go key submits even though the visible button sits outside the form. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>

      <p className="pt-2 text-center text-subhead text-muted">
        {isSignup ? authCopy.haveAccount : authCopy.noAccount}{" "}
        <Link href={`${isSignup ? "/login" : "/signup"}${query}`} className="inline-flex min-h-11 items-center font-semibold text-fg">
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>

      <DemoSheet open={demoOpen} onClose={() => setDemoOpen(false)} />
    </Screen>
  );
}

type AuthResult = { kind: "ok"; redirectTo?: string } | { kind: "error"; message: string } | { kind: "unavailable" };

async function callAuth(mode: Mode, body: { name: string; email: string; password: string }): Promise<AuthResult> {
  if (mode === "login") return quickLogin(body);
  const path = "/api/auth/sign-up/email";
  const payload = mode === "signup" ? body : { email: body.email, password: body.password };
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  } catch {
    return { kind: "error", message: authCopy.offline };
  }
  if (res.ok) return { kind: "ok" };
  // Auth routes not mounted (or email sign-up turned off): say so plainly and offer the demo.
  if (res.status === 404 || res.status === 501) return { kind: "unavailable" };
  const json = (await res.json().catch(() => null)) as { message?: string; code?: string } | null;
  if (json?.code === "EMAIL_PASSWORD_SIGN_UP_DISABLED" || json?.code === "EMAIL_PASSWORD_DISABLED") return { kind: "unavailable" };
  return { kind: "error", message: friendlyAuthError(json) };
}

/** `POST /api/login`: signs in, or creates the account when the email is new. */
async function quickLogin(body: { email: string; password: string }): Promise<AuthResult> {
  try {
    const { redirectTo } = await api.login({ email: body.email, password: body.password });
    return { kind: "ok", redirectTo };
  } catch (err) {
    if (err instanceof ApiError) return err.status === 404 ? { kind: "unavailable" } : { kind: "error", message: err.message };
    return { kind: "error", message: authCopy.offline };
  }
}

/** Signed in with an invite link: take the label seat. A failure never blocks the login. */
async function joinLabel(invite: string): Promise<{ kind: "ok"; redirectTo: string } | { kind: "error"; message: string }> {
  try {
    const { redirectTo } = await api.acceptInvite(invite);
    return { kind: "ok", redirectTo };
  } catch (err) {
    return { kind: "error", message: err instanceof ApiError ? err.message : authCopy.offline };
  }
}

function friendlyAuthError(json: { message?: string; code?: string } | null): string {
  switch (json?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match. Check both and try again.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "There's already an account with this email. Log in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 8 characters for your password.";
    case "INVALID_EMAIL":
      return "That email doesn't look right. Check it and try again.";
    default:
      return json?.message?.replace(/^\[[^\]]+\]\s*/, "") ?? "That didn't work. Try again.";
  }
}

/**
 * The guard sends people to `/login?next=/calendar`: go back there once signed in, but only
 * when the server would send them to Today anyway (not mid-onboarding, not a label admin),
 * and only to a path inside the app.
 */
function resumeOr(next: string | null | undefined, target: string): string {
  const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") && !next.startsWith("/signup");
  return safe && target === "/home" ? next : target;
}

/** After login: label admins go to the roster, artists without a rider to onboarding, everyone else to Today. */
async function nextRoute(mode: Mode): Promise<string> {
  if (mode === "signup") return "/onboarding/connect";
  try {
    const me = await api.me();
    if (me.role === "label_admin") return "/label";
    return me.onboarded ? "/home" : "/onboarding/connect";
  } catch {
    return "/home";
  }
}

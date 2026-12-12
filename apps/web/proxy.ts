import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic page guard (B1). The API still checks every request; this only
 * keeps people from landing on screens they can't use:
 * - artist pages need a signed-in user, label pages need a label admin;
 * - no session → /login?next=…; an artist on /label → /home; an admin without an artist → /label.
 * /api is never matched (big uploads must not pass through the proxy).
 */
const API_URL = process.env.API_URL ?? "http://localhost:4000";
const SESSION_COOKIES = ["better-auth.session_token", "__Secure-better-auth.session_token"];

type MeLite = { user: unknown; role: "artist" | "label_admin" | null; artist: unknown };

async function whoAmI(request: NextRequest): Promise<MeLite | null> {
  try {
    const res = await fetch(`${API_URL}/api/me`, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      signal: AbortSignal.timeout(2000),
    });
    return res.ok ? ((await res.json()) as MeLite) : null;
  } catch {
    return null; // API down or slow: let the page load, it shows its own error state.
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLabel = pathname === "/label" || pathname.startsWith("/label/");
  const toLogin = () => {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  };

  if (!SESSION_COOKIES.some((name) => request.cookies.has(name))) return toLogin();

  const me = await whoAmI(request);
  if (!me) return NextResponse.next();
  if (!me.user) return toLogin();
  if (isLabel && me.role !== "label_admin") return NextResponse.redirect(new URL("/home", request.url));
  if (!isLabel && !me.artist && me.role === "label_admin") return NextResponse.redirect(new URL("/label", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/home/:path*",
    "/calendar/:path*",
    "/create/:path*",
    "/analytics/:path*",
    "/onboarding/:path*",
    "/post/:path*",
    "/profile/:path*",
    "/timeline/:path*",
    "/tools/:path*",
    "/label/:path*",
  ],
};

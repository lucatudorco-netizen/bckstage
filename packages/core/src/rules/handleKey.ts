/**
 * Identity of an artist's public accounts, for the onboarding cache: two
 * accounts that gave the same handles (TikTok, Instagram, YouTube) and the
 * same Spotify artist id read the same public data. Case-insensitive, "@"
 * and profile URLs are ignored.
 */
const KEY_PLATFORMS = ["tiktok", "instagram", "youtube"] as const;

/** "@6teenmolly", "https://www.tiktok.com/@6TeenMolly/" → "6teenmolly". */
export function normalizeHandle(handle: string | null | undefined): string | null {
  if (!handle) return null;
  let h = handle.trim().toLowerCase();
  h = h.replace(/[?#].*$/, "").replace(/\/+$/, "");
  if (h.includes("/")) h = h.slice(h.lastIndexOf("/") + 1);
  h = h.replace(/^@+/, "").trim();
  return h || null;
}

/** "https://open.spotify.com/intl-de/artist/2dHEK…?si=x", "spotify:artist:2dHEK…" or a bare id → lowercase id. */
export function normalizeSpotifyId(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  const m = /artist[/:]([A-Za-z0-9]+)/.exec(v);
  const id = m ? m[1]! : /^[A-Za-z0-9]+$/.test(v) ? v : null;
  return id ? id.toLowerCase() : null;
}

/**
 * Stable key of the handle set, or null when the artist gave no handle at all.
 * Every platform is part of the key, so {tiktok: a} and {tiktok: a, instagram: b} differ.
 */
export function handleSetKey(input: { handles: Partial<Record<string, string | null | undefined>>; spotifyArtistId?: string | null }): string | null {
  const parts = KEY_PLATFORMS.map((p) => `${p}=${normalizeHandle(input.handles[p]) ?? ""}`);
  const spotify = normalizeSpotifyId(input.spotifyArtistId) ?? normalizeSpotifyId(input.handles.spotify);
  parts.push(`spotify=${spotify ?? ""}`);
  return parts.some((p) => !p.endsWith("=")) ? parts.join("|") : null;
}

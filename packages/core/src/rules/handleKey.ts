const KEY_PLATFORMS = ["tiktok", "instagram", "youtube"] as const;

export function normalizeHandle(handle: string | null | undefined): string | null {
  if (!handle) return null;
  let h = handle.trim().toLowerCase();
  h = h.replace(/[?#].*$/, "").replace(/\/+$/, "");
  if (h.includes("/")) h = h.slice(h.lastIndexOf("/") + 1);
  h = h.replace(/^@+/, "").trim();
  return h || null;
}

export function normalizeSpotifyId(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim();
  const m = /artist[/:]([A-Za-z0-9]+)/.exec(v);
  const id = m ? m[1]! : /^[A-Za-z0-9]+$/.test(v) ? v : null;
  return id ? id.toLowerCase() : null;
}

export function handleSetKey(input: { handles: Partial<Record<string, string | null | undefined>>; spotifyArtistId?: string | null }): string | null {
  const parts = KEY_PLATFORMS.map((p) => `${p}=${normalizeHandle(input.handles[p]) ?? ""}`);
  const spotify = normalizeSpotifyId(input.spotifyArtistId) ?? normalizeSpotifyId(input.handles.spotify);
  parts.push(`spotify=${spotify ?? ""}`);
  return parts.some((p) => !p.endsWith("=")) ? parts.join("|") : null;
}

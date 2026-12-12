import type { Job, Media, MediaKind } from "@bckstage/core/contracts";

/** 3.42 → "00:03.4" (trim labels, playhead). */
export function clock(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rest.toFixed(1).padStart(4, "0")}`;
}

/** 74 → "1:14" (library tiles). */
export function duration(sec: number): string {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 12_400_000 → "12.4 MB". */
export function fileSize(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const KIND_LABEL: Record<MediaKind, string> = {
  raw: "Încărcat",
  edited: "Editat",
  short: "Short",
  cover: "Copertă",
  archive: "Video-ul tău",
  refresh: "Clip nou",
};

export const isVideo = (m: Pick<Media, "mime">) => m.mime.startsWith("video/");
export const isImage = (m: Pick<Media, "mime">) => m.mime.startsWith("image/");

/**
 * Output ids from a finished job. The brief (plan/08) says shorts and covers
 * answer `result.mediaIds`, the editor `result.mediaId`; accept either.
 */
export function resultMediaIds(job: Job): string[] {
  const r = job.result ?? {};
  const many = Array.isArray(r.mediaIds) ? r.mediaIds.filter((x): x is string => typeof x === "string") : [];
  const one = typeof r.mediaId === "string" ? [r.mediaId] : [];
  return [...new Set([...many, ...one])];
}

/** Only follow same-app paths from `?return=` (never another origin). */
export function safeReturn(path: string | null): string | null {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return null;
  return path;
}

/** Builds `?a=1&b=2` from the current params plus changes (null removes a key). */
export function withParams(current: URLSearchParams, changes: Record<string, string | null>): string {
  const next = new URLSearchParams(current.toString());
  for (const [k, v] of Object.entries(changes)) {
    if (v === null) next.delete(k);
    else next.set(k, v);
  }
  const qs = next.toString();
  return qs ? `?${qs}` : "?";
}

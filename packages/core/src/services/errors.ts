/**
 * Thrown by services; apps/api turns it into `{ error: { code, message } }`
 * with the HTTP status. `message` is shown to the user as-is.
 */
export class ServiceError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 422 | 500,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Romanian phrase for the nouns services pass to notFound (shown to the user). */
const NOT_FOUND_RO: Record<string, string> = {
  artist: "N-am găsit artistul.",
  file: "N-am găsit fișierul.",
  job: "N-am găsit acțiunea asta.",
  label: "N-am găsit casa de discuri.",
  notification: "N-am găsit notificarea.",
  plan: "N-am găsit planul.",
  post: "N-am găsit postarea.",
  release: "N-am găsit lansarea.",
  show: "N-am găsit concertul.",
};

/**
 * 404 with a readable message. Pass a noun ("artist" → "N-am găsit artistul.")
 * or a full sentence, which is used as-is ("Linkul ăsta nu există.").
 */
export const notFound = (what: string) => {
  const t = what.trim();
  const known = NOT_FOUND_RO[t.toLowerCase()];
  const sentence = /[.!?]$/.test(t) || /^\p{Lu}/u.test(t) || t.split(/\s+/).length > 3;
  const message = known ?? (sentence ? (/[.!?]$/.test(t) ? t : `${t}.`) : "N-am găsit ce cauți.");
  return new ServiceError(404, "not_found", message);
};
export const conflict = (code: string, message: string) => new ServiceError(409, code, message);
export const badRequest = (code: string, message: string) => new ServiceError(400, code, message);

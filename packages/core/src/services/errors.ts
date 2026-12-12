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

/**
 * 404 with a readable message. Pass a noun ("artist" → "We couldn't find that artist.")
 * or a full sentence, which is used as-is ("This invite link doesn't exist.").
 */
export const notFound = (what: string) => {
  const t = what.trim();
  const sentence = /[.!?]$/.test(t) || /^[A-Z]/.test(t) || t.split(/\s+/).length > 3;
  const message = sentence ? (/[.!?]$/.test(t) ? t : `${t}.`) : `We couldn't find that ${t}.`;
  return new ServiceError(404, "not_found", message);
};
export const conflict = (code: string, message: string) => new ServiceError(409, code, message);
export const badRequest = (code: string, message: string) => new ServiceError(400, code, message);

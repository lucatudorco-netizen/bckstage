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

export const notFound = (what: string) => new ServiceError(404, "not_found", `We couldn't find that ${what}.`);
export const conflict = (code: string, message: string) => new ServiceError(409, code, message);
export const badRequest = (code: string, message: string) => new ServiceError(400, code, message);

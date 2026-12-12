/** Green for growth, red for decline, grey when we can't tell. */
export const deltaTone = (d: number | null | undefined) => (d === null || d === undefined ? "text-dim" : d >= 0 ? "text-ok" : "text-bad");

/** What to tell the label when a read fails: what happened and what to do, once. */
export function loadErrorMessage(err: Error): string {
  const status = "status" in err && typeof err.status === "number" ? err.status : null;
  if (status === 0) return err.message;
  if (status === 401) return "You're signed out. Log in again to see your roster.";
  if (status === 403) return "This account isn't a label admin, so it can't see the roster.";
  return "The server had a problem. Try again in a moment.";
}

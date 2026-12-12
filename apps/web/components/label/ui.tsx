/** Green for growth, red for decline, grey when we can't tell. */
export const deltaTone = (d: number | null | undefined) => (d === null || d === undefined ? "text-dim" : d >= 0 ? "text-ok" : "text-bad");

/** What to tell the label when a read fails: what happened and what to do, once. */
export function loadErrorMessage(err: Error): string {
  const status = "status" in err && typeof err.status === "number" ? err.status : null;
  if (status === 0) return err.message;
  if (status === 401) return "Nu mai ești conectat. Intră din nou în cont ca să-ți vezi artiștii.";
  if (status === 403) return "Contul ăsta nu e admin la o casă de discuri, deci nu vede artiștii.";
  return "Serverul a avut o problemă. Încearcă din nou peste puțin.";
}

/** Romanian count: "1 loc", "5 locuri", "20 de locuri" (20+ and round hundreds take "de"). */
export function count(n: number, one: string, other: string): string {
  if (n === 1) return `1 ${one}`;
  const rest = n % 100;
  return `${n} ${rest === 0 || rest >= 20 ? "de " : ""}${other}`;
}

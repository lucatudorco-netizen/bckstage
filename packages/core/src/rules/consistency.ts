import type { Consistency } from "../contracts";

type Row = { kind: string; status: string; date: string };

/** Planned vs posted vs missed for content posts up to today. */
export function consistencyOf(rows: Row[], today: string): Consistency {
  const content = rows.filter((r) => r.kind === "content" && r.date <= today);
  const posted = content.filter((r) => r.status === "posted").length;
  const missed = content.filter((r) => r.status === "missed" || (r.status === "approved" && r.date < today)).length;
  const planned = content.filter((r) => !["rejected", "rejected_by_critic", "proposed", "pending_artist"].includes(r.status)).length;
  return { planned, posted, missed };
}

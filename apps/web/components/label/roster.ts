import type { Consistency, Goal, Metric, RosterArtist, Stat } from "@bckstage/core/contracts";
import { compact, shortDate } from "@/lib/format";

export type SortKey = "momentum" | "consistency" | "name";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "momentum", label: "Creștere" },
  { value: "consistency", label: "Regularitate" },
  { value: "name", label: "Nume" },
];

/** Below this share of planned posts actually posted, the roster flags the artist. */
const LOW_CONSISTENCY = 0.6;

/** Posted / planned over the last 30 days, or null when nothing was planned. */
export function consistencyRatio(c: Consistency): number | null {
  return c.planned > 0 ? c.posted / c.planned : null;
}

export function isLowConsistency(c: Consistency): boolean {
  const ratio = consistencyRatio(c);
  return ratio !== null && ratio < LOW_CONSISTENCY;
}

export function consistencyLine(c: Consistency): string {
  if (c.planned === 0) return "Nimic planificat în 30 de zile";
  return `A postat ${c.posted} din ${c.planned} (30 de zile)`;
}

/** The number each roster row leads with: the first stat (monthly listeners). */
export const keyStat = (a: RosterArtist): Stat | undefined => a.stats[0];

/** The stat the Breakout Radar series is built from: the main platform's followers. */
export function followersStat(stats: Stat[]): Stat | undefined {
  return stats.find((s) => s.key.endsWith(":followers")) ?? stats[1];
}

function momentum(a: RosterArtist): number {
  return keyStat(a)?.metric?.delta7d ?? Number.NEGATIVE_INFINITY;
}

export function sortRoster(list: RosterArtist[], by: SortKey): RosterArtist[] {
  const byName = (x: RosterArtist, y: RosterArtist) => x.artist.name.localeCompare(y.artist.name);
  const sorted = [...list];
  if (by === "name") return sorted.sort(byName);
  if (by === "momentum") return sorted.sort((x, y) => momentum(y) - momentum(x) || byName(x, y));
  return sorted.sort((x, y) => {
    const rx = consistencyRatio(x.consistency) ?? -1;
    const ry = consistencyRatio(y.consistency) ?? -1;
    return ry - rx || y.consistency.planned - x.consistency.planned || byName(x, y);
  });
}

/** Share of the goal reached, 0–100, or null when we don't have the current number. */
export function goalPercent(goal: Goal): number | null {
  if (!goal.current || goal.target <= 0) return null;
  return Math.min(100, (goal.current.value / goal.target) * 100);
}

/** Short goal status for a roster row. */
export function goalStatus(goal: Goal | null): string {
  if (!goal) return "Fără obiectiv";
  if (goal.status === "achieved") return "Obiectiv atins";
  if (goal.status === "missed") return "Obiectiv ratat";
  const pct = goalPercent(goal);
  if (pct === null) return `Obiectiv ${compact(goal.target)}, fără date încă`;
  return `Obiectiv: ${Math.round(pct)}% din ${compact(goal.target)}`;
}

export const goalDeadline = (goal: Goal) => `până pe ${shortDate(goal.deadline)}`;

/** "3.07" (7-day slope over 30-day slope) → "3,1×". */
export function accelerationLabel(acceleration: number): string {
  const rounded = Math.round(acceleration * 10) / 10;
  return `${rounded.toFixed(rounded >= 10 ? 0 : 1).replace(".", ",")}×`;
}

/** Same source and date for every metric? Then one footer line is enough. */
export function sharedSource(metrics: (Metric | null | undefined)[]): Pick<Metric, "source" | "capturedAt"> | null {
  const present = metrics.filter((m): m is Metric => Boolean(m));
  const first = present[0];
  if (!first) return null;
  const same = present.every((m) => m.source === first.source && m.capturedAt === first.capturedAt);
  return same ? { source: first.source, capturedAt: first.capturedAt } : null;
}

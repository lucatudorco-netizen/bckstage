import type { Source } from "@bckstage/core/contracts";

type Sourced = { source: Source; capturedAt: string };

export function sharedSource(items: Sourced[]): Sourced | null {
  if (items.length === 0) return null;
  const [first] = items;
  const day = (iso: string) => iso.slice(0, 10);
  return items.every((i) => i.source === first.source && day(i.capturedAt) === day(first.capturedAt)) ? first : null;
}

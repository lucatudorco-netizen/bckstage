import type { CalendarItem } from "@bckstage/core/contracts";
import { cn } from "@/lib/utils";

export type MarkerKind = "posted" | "planned" | "deadline" | "moment" | "missed";

export function markerOf(item: CalendarItem): MarkerKind {
  if (item.kind === "missed" || item.status === "missed") return "missed";
  if (item.kind === "deadline") return "deadline";
  if (item.kind === "key_moment") return "moment";
  return item.status === "posted" ? "posted" : "planned";
}

const ORDER: MarkerKind[] = ["missed", "deadline", "moment", "posted", "planned"];

/** One marker per kind present on a day, in a stable order, at most three. */
export function dayMarkers(items: CalendarItem[]): MarkerKind[] {
  const present = new Set(items.map(markerOf));
  return ORDER.filter((k) => present.has(k)).slice(0, 3);
}

/** Monochrome shapes, so kinds read without colour; only "missed" is red. */
export function Marker({ kind, onLight = false, className }: { kind: MarkerKind; onLight?: boolean; className?: string }) {
  const fill = onLight ? "bg-bg" : "bg-fg";
  const ring = onLight ? "border-bg" : "border-fg";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block shrink-0",
        kind === "posted" && `size-[5px] rounded-full ${fill}`,
        kind === "planned" && `size-[5px] rounded-full border ${ring}`,
        kind === "deadline" && `h-[2px] w-[7px] rounded-full ${fill}`,
        kind === "moment" && `size-[5px] rotate-45 rounded-[1px] ${fill}`,
        kind === "missed" && "size-[5px] rounded-full bg-bad",
        className,
      )}
    />
  );
}

const LEGEND: { kind: MarkerKind; label: string }[] = [
  { kind: "posted", label: "Publicat" },
  { kind: "planned", label: "Planificat" },
  { kind: "deadline", label: "Termen" },
  { kind: "moment", label: "Moment" },
  { kind: "missed", label: "Ratat" },
];

export function MarkerLegend() {
  return (
    <ul aria-label="Legendă" className="flex justify-between gap-2 px-2 text-caption whitespace-nowrap text-dim">
      {LEGEND.map(({ kind, label }) => (
        <li key={kind} className="flex items-center gap-1">
          <Marker kind={kind} className="scale-125" />
          {label}
        </li>
      ))}
    </ul>
  );
}

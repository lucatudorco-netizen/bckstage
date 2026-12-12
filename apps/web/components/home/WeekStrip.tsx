import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { WeekDay } from "@bckstage/core/contracts";
import { dayNumber, fromIso, weekdayInitial } from "@/components/calendar/dates";
import { cn } from "@/lib/utils";

type Marker = "posted" | "planned" | "missed" | "event" | null;

const PLANNED = new Set(["approved", "media_ready", "publishing", "pending_artist", "proposed"]);

function markerFor(day: WeekDay): Marker {
  if (day.postStatus === "posted") return "posted";
  if (day.postStatus === "missed" || day.kinds.includes("missed")) return "missed";
  if (day.postStatus && PLANNED.has(day.postStatus)) return "planned";
  if (day.kinds.includes("deadline") || day.kinds.includes("key_moment")) return "event";
  return null;
}

const MARKER_LABEL: Record<Exclude<Marker, null>, string> = {
  posted: "publicat",
  planned: "postare planificată",
  missed: "postare ratată",
  event: "termen sau moment important",
};

/** This week, Monday to Sunday. Each day opens in the calendar. */
export function WeekStrip({ week }: { week: WeekDay[] }) {
  return (
    <section aria-label="Săptămâna asta" className="flex flex-col gap-2 rounded-card bg-card px-2 pt-3 pb-2">
      <Link href="/calendar" className="mx-2 flex min-h-8 items-center justify-between">
        <h2 className="text-subhead font-semibold">Săptămâna asta</h2>
        <span className="flex items-center gap-0.5 text-footnote text-dim">
          Calendar
          <ChevronRight aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
        </span>
      </Link>
      <ol className="grid grid-cols-7">
        {week.map((day) => {
          const marker = markerFor(day);
          const name = fromIso(day.date).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" });
          return (
            <li key={day.date}>
              <Link
                href={`/calendar?date=${day.date}`}
                aria-label={`${name}${day.isToday ? ", azi" : ""}${marker ? `, ${MARKER_LABEL[marker]}` : ""}`}
                aria-current={day.isToday ? "date" : undefined}
                className={cn(
                  "mx-auto flex h-[68px] w-11 flex-col items-center justify-center gap-1 rounded-full transition-transform active:scale-[0.96]",
                  day.isToday ? "bg-fg text-bg" : "text-fg",
                )}
              >
                <span className={cn("text-caption font-medium", day.isToday ? "text-bg/60" : "text-dim")}>{weekdayInitial(day.date)}</span>
                <span className="text-callout font-semibold tabular-nums">{dayNumber(day.date)}</span>
                <DayMarker marker={marker} onLight={day.isToday} />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function DayMarker({ marker, onLight }: { marker: Marker; onLight: boolean }) {
  if (!marker) return <span aria-hidden="true" className="size-1.5" />;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-1.5 rounded-full",
        marker === "posted" && (onLight ? "bg-bg" : "bg-fg"),
        marker === "planned" && (onLight ? "border border-bg" : "border border-fg"),
        marker === "missed" && "bg-bad",
        marker === "event" && (onLight ? "bg-bg/40" : "bg-dim"),
      )}
    />
  );
}

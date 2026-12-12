"use client";
import { useRef } from "react";
import type { CalendarItem } from "@bckstage/core/contracts";
import { cn } from "@/lib/utils";
import { dayNumber, fromIso, monthGrid, monthOf, todayIso } from "./dates";
import { Marker, dayMarkers, markerOf } from "./markers";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Props = {
  month: string;
  selected: string;
  itemsByDate: Map<string, CalendarItem[]>;
  onSelect: (date: string) => void;
  onSwipe: (direction: 1 | -1) => void;
};

/** Monday-first month grid. Swipe left/right changes month (the chevrons do the same). */
export function MonthGrid({ month, selected, itemsByDate, onSelect, onSwipe }: Props) {
  const today = todayIso();
  const touchX = useRef<number | null>(null);

  return (
    <div
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 60) onSwipe(dx < 0 ? 1 : -1);
      }}
    >
      <div className="grid grid-cols-7 pb-1" aria-hidden="true">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="text-center text-caption font-medium text-dim">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {monthGrid(month).map((date) => {
          const items = itemsByDate.get(date) ?? [];
          const inMonth = monthOf(date) === month;
          const isToday = date === today;
          const isSelected = date === selected;
          const markers = dayMarkers(items);
          return (
            <button
              key={date}
              type="button"
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              aria-label={cellLabel(date, items, isToday)}
              onClick={() => onSelect(date)}
              className="flex h-12 flex-col items-center justify-start gap-[3px] pt-1 transition-transform active:scale-[0.94]"
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-callout tabular-nums",
                  isToday ? "bg-fg font-semibold text-bg" : inMonth ? "font-medium text-fg" : "font-medium text-line",
                  isSelected && !isToday && "ring-[1.5px] ring-fg",
                  isSelected && isToday && "ring-[1.5px] ring-fg ring-offset-2 ring-offset-bg",
                )}
              >
                {dayNumber(date)}
              </span>
              <span className="flex h-[5px] items-center gap-[3px]">
                {markers.map((k) => (
                  <Marker key={k} kind={k} className={inMonth ? undefined : "opacity-40"} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function cellLabel(date: string, items: CalendarItem[], isToday: boolean): string {
  const d = fromIso(date);
  const name = `${WEEKDAY_NAMES[(d.getDay() + 6) % 7]} ${d.getDate()} ${d.toLocaleDateString("en-GB", { month: "long" })}`;
  const kinds = items.map(markerOf);
  const parts = [name, isToday ? "today" : null];
  const posts = kinds.filter((k) => k === "posted" || k === "planned").length;
  if (posts) parts.push(`${posts} post${posts > 1 ? "s" : ""}`);
  if (kinds.includes("deadline")) parts.push("deadline");
  if (kinds.includes("moment")) parts.push("key moment");
  if (kinds.includes("missed")) parts.push("missed post");
  return parts.filter(Boolean).join(", ");
}

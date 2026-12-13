"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CalendarItem } from "@bckstage/core/contracts";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, Skeleton } from "@/components/app";
import { longDate, relativeDay, shortDate } from "@/lib/format";
import { useCalendar } from "@/lib/queries";
import { addMonths, monthGrid, monthOf, monthTitle, todayIso } from "./dates";
import { DayAgenda, sortItems } from "./DayAgenda";
import { MarkerLegend } from "./markers";
import { MonthGrid } from "./MonthGrid";
import { useMoveToTomorrow } from "./useMoveToTomorrow";
import { withoutRetryHint } from "@/components/home/copy";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function CalendarView({ initialDate }: { initialDate: string | null }) {
  const start = initialDate && ISO_DATE.test(initialDate) ? initialDate : todayIso();
  const [month, setMonth] = useState(monthOf(start));
  const [selected, setSelected] = useState(start);

  const grid = monthGrid(month);
  const from = grid[0];
  const to = grid[grid.length - 1];
  const { data, isPending, isError, error, refetch } = useCalendar(from, to);
  const { moved, move } = useMoveToTomorrow();

  const items = useMemo(
    () =>
      (data?.items ?? []).map((item): CalendarItem => {
        const date = item.plannedPostId ? moved[item.plannedPostId] : undefined;
        return date ? { ...item, date, kind: "post", status: "approved" } : item;
      }),
    [data, moved],
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of items) map.set(item.date, [...(map.get(item.date) ?? []), item]);
    return map;
  }, [items]);

  const changeMonth = (delta: 1 | -1) => {
    const next = addMonths(month, delta);
    setMonth(next);
    setSelected(next === monthOf(todayIso()) ? todayIso() : next);
  };
  const select = (date: string) => {
    setSelected(date);
    if (monthOf(date) !== month) setMonth(monthOf(date));
  };
  const goToday = () => select(todayIso());
  const showToday = selected !== todayIso();

  return (
    <>
      <LargeTitle
        title="Calendar"
        trailing={
          <div className="-mr-2 flex items-center">
            {/* Always rendered (hidden when on today) so the title never shifts. */}
            <button
              type="button"
              onClick={goToday}
              aria-hidden={!showToday}
              tabIndex={showToday ? 0 : -1}
              className={`flex h-11 items-center px-2 text-body font-medium text-muted active:opacity-60 ${showToday ? "" : "invisible"}`}
            >
              Azi
            </button>
            <Link href="/timeline/new" aria-label="Plan nou" className="flex size-11 items-center justify-center rounded-full active:bg-card">
              <Plus className="size-7" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        }
      />

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <section aria-label={monthTitle(month)} className="flex flex-col gap-2 rounded-card bg-card px-2 pt-2 pb-3">
          <div className="flex items-center justify-between pl-3">
            <h2 className="text-title3 font-semibold tracking-sub" aria-live="polite">
              {monthTitle(month)}
            </h2>
            <div className="flex">
              <button type="button" aria-label="Luna trecută" onClick={() => changeMonth(-1)} className="flex size-11 items-center justify-center rounded-full active:bg-raised">
                <ChevronLeft className="size-6" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Luna viitoare" onClick={() => changeMonth(1)} className="flex size-11 items-center justify-center rounded-full active:bg-raised">
                <ChevronRight className="size-6" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
          <MonthGrid month={month} selected={selected} itemsByDate={itemsByDate} onSelect={select} onSwipe={changeMonth} />
          <MarkerLegend />
        </section>

        {isPending ? (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Se încarcă">
            <Skeleton className="h-5 w-40 rounded-full" />
            <Skeleton className="h-[148px]" />
          </div>
        ) : isError ? (
          <ErrorState message={`${withoutRetryHint(error.message)} Postările tale rămân programate.`} onRetry={() => refetch()} />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={`Nimic planificat în ${monthTitle(month).split(" ")[0].toLowerCase()}`}
            action={
              <ButtonLink href="/timeline/new" size="md" className="px-6">
                Fă un plan
              </ButtonLink>
            }
          />
        ) : (
          <SelectedDay date={selected} items={itemsByDate.get(selected) ?? []} allItems={items} onSelect={select} onMove={move} />
        )}
      </div>
    </>
  );
}

function SelectedDay({
  date,
  items,
  allItems,
  onSelect,
  onMove,
}: {
  date: string;
  items: CalendarItem[];
  allItems: CalendarItem[];
  onSelect: (d: string) => void;
  onMove: (plannedPostId: string) => void;
}) {
  const rel = relativeDay(date);
  const heading = rel === "Azi" || rel === "Mâine" || rel === "Ieri" ? `${rel}, ${shortDate(date)}` : longDate(date);
  const next = sortItems(allItems.filter((i) => i.date > date)).sort((a, b) => a.date.localeCompare(b.date))[0];

  return (
    <section aria-label={heading} className="flex flex-col gap-2">
      <h2 className="px-1 text-subhead font-semibold">{heading}</h2>
      {items.length > 0 ? (
        <DayAgenda items={items} onMove={onMove} />
      ) : (
        <div className="flex flex-col gap-1 rounded-card bg-card px-4 py-4">
          <p className="text-subhead text-muted">Nimic în ziua asta</p>
          {next ? (
            <button type="button" onClick={() => onSelect(next.date)} className="-mx-1 flex min-h-11 items-center gap-1 self-start px-1 text-left text-subhead font-semibold active:opacity-60">
              Urmează: {next.title}, {relativeDay(next.date)}
              <ChevronRight aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.4} />
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}

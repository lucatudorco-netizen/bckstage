"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LargeTitle, Screen, Skeleton } from "@/components/app";
import { CalendarView } from "@/components/calendar/CalendarView";

/** `/calendar?date=YYYY-MM-DD` opens on that day (Home week strip, deadline notifications). */
function CalendarWithParams() {
  const date = useSearchParams().get("date");
  return <CalendarView key={date ?? "today"} initialDate={date} />;
}

export default function CalendarPage() {
  return (
    <Screen tabs>
      <Suspense
        fallback={
          <>
            <LargeTitle title="Calendar" />
            <Skeleton className="h-[392px]" />
          </>
        }
      >
        <CalendarWithParams />
      </Suspense>
    </Screen>
  );
}

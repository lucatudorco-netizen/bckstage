"use client";
import { CalendarPlus } from "lucide-react";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, ListGroup, ListRow, Screen } from "@/components/app";
import { GoalCard, StatsGrid, StatsSource } from "@/components/home/HomeStats";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { MascotLine } from "@/components/home/MascotLine";
import { NotificationsButton } from "@/components/home/NotificationsButton";
import { RecommendationCard } from "@/components/home/RecommendationCard";
import { TodayCard } from "@/components/home/TodayCard";
import { WeekStrip } from "@/components/home/WeekStrip";
import { withoutRetryHint } from "@/components/home/copy";
import { longDate } from "@/lib/format";
import { useHome } from "@/lib/queries";

export default function HomePage() {
  const { data, isPending, isError, error, refetch } = useHome();
  const upNext = data?.today ?? data?.next ?? null;
  // The server's "today" (no `new Date()` in render: cacheComponents prerenders this page).
  const today = data?.week.find((d) => d.isToday)?.date;

  return (
    <Screen tabs>
      <LargeTitle eyebrow={today ? longDate(today) : "\u00a0"} title="Today" trailing={<NotificationsButton />} className="pb-1" />
      {isPending ? (
        <HomeSkeleton />
      ) : isError ? (
        <ErrorState message={`${withoutRetryHint(error.message)} Your plan and numbers are safe.`} onRetry={() => refetch()} />
      ) : (
        <>
          <MascotLine message={data.mascotMessage} />
          {upNext ? (
            <>
              <TodayCard post={upNext} isToday={Boolean(data.today)} />
              <ListGroup>
                <ListRow
                  href="/timeline/new"
                  leading={
                    <span className="flex size-9 items-center justify-center rounded-inner bg-raised">
                      <CalendarPlus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  }
                  title="New plan"
                  subtitle="For a release, a show or a goal"
                />
              </ListGroup>
            </>
          ) : (
            <EmptyState
              className="rounded-card bg-card py-8"
              title="Nothing planned yet"
              body="Tell us what you're working toward and we'll plan your posts around it."
              action={
                <ButtonLink href="/timeline/new" size="md" className="px-6">
                  Make a plan
                </ButtonLink>
              }
            />
          )}
          <StatsGrid stats={data.stats} />
          {data.goal ? <GoalCard goal={data.goal} /> : null}
          <StatsSource stats={data.stats} goal={data.goal} />
          <WeekStrip week={data.week} />
          {data.recommendation ? <RecommendationCard rec={data.recommendation} /> : null}
        </>
      )}
    </Screen>
  );
}

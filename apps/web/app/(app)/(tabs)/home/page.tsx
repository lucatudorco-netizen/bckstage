"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, ListGroup, ListRow, Screen } from "@/components/app";
import { GoalCard, StatsGrid, StatsSource } from "@/components/home/HomeStats";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { NotificationsButton } from "@/components/home/NotificationsButton";
import { RecommendationCard } from "@/components/home/RecommendationCard";
import { TodayCard } from "@/components/home/TodayCard";
import { WeekStrip } from "@/components/home/WeekStrip";
import { JuryWelcome } from "@/components/home/JuryWelcome";
import { withoutRetryHint } from "@/components/home/copy";
import { longDate } from "@/lib/format";
import { useHome, useProfile } from "@/lib/queries";

export default function HomePage() {
  const { data, isPending, isError, error, refetch } = useHome();
  const router = useRouter();
  const welcome = useSearchParams().get("welcome") === "1";
  const profile = useProfile();
  const upNext = data?.today ?? data?.next ?? null;
  const today = data?.week.find((d) => d.isToday)?.date;

  return (
    <Screen tabs>
      {welcome ? <JuryWelcome profile={profile.data} reviewTimelineId={data?.reviewTimelineId ?? null} onClose={() => router.replace("/home")} /> : null}
      <LargeTitle eyebrow={today ? longDate(today) : "\u00a0"} title="Azi" trailing={<NotificationsButton />} className="pb-1" />
      {isPending ? (
        <HomeSkeleton />
      ) : isError ? (
        <ErrorState message={`${withoutRetryHint(error.message)} Planul și cifrele tale sunt în siguranță.`} onRetry={() => refetch()} />
      ) : (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
          <div className="flex flex-col gap-4">
            {upNext ? (
              <>
                <TodayCard post={upNext} isToday={Boolean(data.today)} />
                <ListGroup className="lg:hidden">
                  <ListRow
                    href="/timeline/new"
                    leading={
                      <span className="flex size-9 items-center justify-center rounded-inner shadow-[inset_0_0_0_1px_rgb(242_239_233/0.1)]">
                        <CalendarPlus className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
                      </span>
                    }
                    title="Plan nou"
                  />
                </ListGroup>
              </>
            ) : data.reviewTimelineId ? (
              <EmptyState
                className="rounded-card bg-card py-8"
                title="Ideile tale te așteaptă"
                body="Nimic nu se publică fără tine."
                action={
                  <ButtonLink href={`/timeline/${data.reviewTimelineId}/review`} size="md" className="px-6">
                    Vezi ideile
                  </ButtonLink>
                }
              />
            ) : (
              <EmptyState
                className="rounded-card bg-card py-8"
                title="Nimic planificat încă"
                action={
                  <ButtonLink href="/timeline/new" size="md" className="px-6">
                    Fă un plan
                  </ButtonLink>
                }
              />
            )}
          </div>
          <div className="flex flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <StatsGrid stats={data.stats} />
            {data.goal ? <GoalCard goal={data.goal} /> : null}
            <StatsSource stats={data.stats} goal={data.goal} />
          </div>
          <div className="flex flex-col gap-4 lg:col-start-1 lg:row-start-2">
            <WeekStrip week={data.week} />
            {data.recommendation ? <RecommendationCard rec={data.recommendation} /> : null}
          </div>
        </div>
      )}
    </Screen>
  );
}

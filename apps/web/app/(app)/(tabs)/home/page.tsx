"use client";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, Screen } from "@/components/app";
import { TopSongCard } from "@/components/analytics/TopSongs";
import { StatsGrid } from "@/components/home/HomeStats";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { RecommendationCard } from "@/components/home/RecommendationCard";
import { TodayCard } from "@/components/home/TodayCard";
import { WeekStrip } from "@/components/home/WeekStrip";
import { withoutRetryHint } from "@/components/home/copy";
import { longDate } from "@/lib/format";
import { useAnalytics, useHome } from "@/lib/queries";

export default function HomePage() {
  const { data, isPending, isError, error, refetch } = useHome();
  const analytics = useAnalytics();
  const upNext = data?.today ?? data?.next ?? null;
  const today = data?.week.find((d) => d.isToday)?.date;
  const topSong = analytics.data?.topSongs?.[0] ?? null;

  return (
    <Screen tabs>
      <LargeTitle eyebrow={today ? longDate(today) : " "} title="Azi" className="pb-1" />
      {isPending ? (
        <HomeSkeleton />
      ) : isError ? (
        <ErrorState message={`${withoutRetryHint(error.message)} Planul și cifrele tale sunt în siguranță.`} onRetry={() => refetch()} />
      ) : (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <div className="flex flex-col gap-4 max-lg:contents">
            <div className="max-lg:order-1">
              {upNext ? (
                <TodayCard post={upNext} isToday={Boolean(data.today)} />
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
            {data.recommendation ? (
              <div className="max-lg:order-5">
                <RecommendationCard rec={data.recommendation} />
              </div>
            ) : null}
          </div>
          <div className="flex flex-col gap-4 max-lg:contents">
            <div className="max-lg:order-2">
              <StatsGrid stats={data.stats} />
            </div>
            {topSong ? (
              <div className="max-lg:order-3">
                <TopSongCard song={topSong} />
              </div>
            ) : null}
            <div className="max-lg:order-4">
              <WeekStrip week={data.week} />
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}

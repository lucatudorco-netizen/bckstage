"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, ListGroup, ListRow, Screen } from "@/components/app";
import { GoalCard, StatsGrid, StatsSource } from "@/components/home/HomeStats";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { MascotLine } from "@/components/home/MascotLine";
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
                  title="Plan nou"
                  subtitle="Pentru o lansare, un concert sau un obiectiv"
                />
              </ListGroup>
            </>
          ) : data.reviewTimelineId ? (
            <EmptyState
              className="rounded-card bg-card py-8"
              title="Ideile tale te așteaptă"
              body="Glisează dreapta ca să aprobi, stânga ca să respingi. Nimic nu se publică fără tine."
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
              body="Spune-ne ce urmează și îți planificăm postările."
              action={
                <ButtonLink href="/timeline/new" size="md" className="px-6">
                  Fă un plan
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

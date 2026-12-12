"use client";
import { useParams } from "next/navigation";
import { Eye } from "lucide-react";
import { ButtonLink, ErrorState, NavBar, Screen, Skeleton } from "@/components/app";
import { ConsistencySection, GoalsSection, RecentPostsSection, StatsGrid, UpcomingSection } from "./ArtistSections";
import { loadErrorMessage } from "./ui";
import { ApiError } from "@/lib/api-client";
import { useLabelArtist } from "@/lib/queries";

/** Read-only view of one roster artist: numbers, goals, posting, plan, results. */
export function ArtistDetail() {
  const { id } = useParams<{ id: string }>();
  const detail = useLabelArtist(id);

  if (detail.isPending) return <ArtistLoading />;

  if (detail.isError) {
    const notOnRoster = detail.error instanceof ApiError && (detail.error.status === 404 || detail.error.status === 403);
    return (
      <Screen>
        <NavBar back="/label" />
        {notOnRoster ? (
          <div className="flex flex-col items-center gap-3 rounded-card bg-card px-6 py-8 text-center">
            <p className="text-body font-semibold">Artistul nu e printre artiștii tăi</p>
            <p className="text-subhead text-muted">Poate a plecat de la casa de discuri sau linkul e greșit.</p>
            <ButtonLink href="/label" variant="secondary" size="md" className="mt-1 bg-line">
              Înapoi la artiști
            </ButtonLink>
          </div>
        ) : (
          <ErrorState message={loadErrorMessage(detail.error)} onRetry={() => detail.refetch()} />
        )}
      </Screen>
    );
  }

  const { artist, stats, goals, consistency, calendar, posts } = detail.data;
  return (
    <Screen className="gap-6">
      <div className="flex flex-col gap-1">
        <NavBar back="/label" />
        <header className="flex flex-col gap-0.5 px-1 pt-1">
          <h1 className="text-title1 font-bold tracking-title text-balance">{artist.name}</h1>
          <p className="text-subhead text-muted">{[artist.genre, artist.city].filter(Boolean).join(" · ")}</p>
        </header>
      </div>
      <StatsGrid stats={stats} />
      <GoalsSection goals={goals} />
      <ConsistencySection consistency={consistency} calendar={calendar} />
      <UpcomingSection calendar={calendar} />
      <RecentPostsSection posts={posts} />
      <p className="flex items-center justify-center gap-2 pt-2 pb-4 text-footnote text-dim">
        <Eye aria-hidden="true" className="size-4" strokeWidth={2} />
        Doar vizualizare. Artistul decide ce postează.
      </p>
    </Screen>
  );
}

export function ArtistLoading() {
  return (
    <Screen>
      <NavBar back="/label" />
      <ArtistSkeleton />
    </Screen>
  );
}

function ArtistSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-1" aria-busy="true" aria-label="Se încarcă artistul">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-44 rounded-xl" />
        <Skeleton className="h-4 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-[108px]" />
        <Skeleton className="h-[108px]" />
        <Skeleton className="col-span-2 h-[108px]" />
      </div>
      <Skeleton className="h-36" />
      <Skeleton className="h-48" />
    </div>
  );
}

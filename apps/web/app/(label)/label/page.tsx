"use client";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, Screen, Skeleton } from "@/components/app";
import { BreakoutRadar } from "@/components/label/BreakoutRadar";
import { RosterList } from "@/components/label/RosterList";
import { SeatsStrip } from "@/components/label/Seats";
import { loadErrorMessage } from "@/components/label/ui";
import { useRoster } from "@/lib/queries";

/** Label home: seats, Breakout Radar and the whole roster (Flow 6). */
export default function RosterPage() {
  const roster = useRoster();

  if (roster.isPending) {
    return (
      <Screen>
        <RosterSkeleton />
      </Screen>
    );
  }

  if (roster.isError) {
    return (
      <Screen>
        <LargeTitle title="Artiștii tăi" />
        <ErrorState message={loadErrorMessage(roster.error)} onRetry={() => roster.refetch()} />
      </Screen>
    );
  }

  const { org, artists } = roster.data;
  return (
    <Screen className="gap-6">
      <div className="flex flex-col gap-4">
        <LargeTitle eyebrow="Casă de discuri" title={org.name} />
        <SeatsStrip org={org} />
      </div>
      {artists.length === 0 ? (
        <EmptyState
          title="Invită primul artist"
          body="Când acceptă, îi vezi aici cifrele, postările și obiectivele."
          action={
            <ButtonLink href="/label/seats" size="md" className="px-6">
              Invită artiști
            </ButtonLink>
          }
        />
      ) : (
        <>
          <BreakoutRadar roster={roster.data} />
          <RosterList artists={artists} />
        </>
      )}
    </Screen>
  );
}

function RosterSkeleton() {
  return (
    <div className="flex flex-col gap-6 pt-2" aria-busy="true" aria-label="Se încarcă artiștii">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-16 rounded-full" />
        <Skeleton className="h-9 w-56 rounded-xl" />
        <Skeleton className="mt-2 h-[84px]" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-40 rounded-full" />
        <Skeleton className="h-[264px]" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-11 rounded-button" />
        <Skeleton className="h-[360px]" />
      </div>
    </div>
  );
}

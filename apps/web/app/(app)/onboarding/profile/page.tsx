"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ButtonLink, EmptyState, ErrorState, LargeTitle, NavBar, Screen, ScreenSkeleton } from "@/components/app";
import { riderCopy as copy } from "@/components/onboarding/copy";
import { PersonaSheetView } from "@/components/rider/PersonaSheetView";
import { useProfile } from "@/lib/queries";

/**
 * `/onboarding/profile` (step 3 of 3): the rider reveal.
 * `?from=profile` opens it from the Profile tab: back to /profile, no onboarding progress, no reveal.
 */
function Rider() {
  const fromProfile = useSearchParams().get("from") === "profile";
  const profile = useProfile();
  const persona = profile.data?.persona ?? null;

  return (
    <Screen bottom={!fromProfile && persona ? <ButtonLink href="/home">{copy.goToday}</ButtonLink> : undefined}>
      {fromProfile ? <NavBar back="/profile" /> : <NavBar progress={{ step: 3, of: 3 }} />}
      {profile.isPending ? (
        <ScreenSkeleton blocks={4} />
      ) : profile.isError ? (
        <div className="flex flex-1 flex-col justify-center">
          <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />
        </div>
      ) : !persona ? (
        <div className="flex flex-1 flex-col justify-center">
          <EmptyState
            title={copy.emptyTitle}
            body={copy.emptyBody}
            action={
              <ButtonLink href="/onboarding/analyzing" variant="secondary" size="md">
                {copy.emptyAction}
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-6 pb-6">
          <LargeTitle title={copy.title} subtitle={copy.sub} className={fromProfile ? undefined : "animate-in fade-in duration-500 motion-reduce:animate-none"} />
          <PersonaSheetView profile={profile.data} persona={persona} reveal={!fromProfile} />
        </div>
      )}
    </Screen>
  );
}

export default function RiderPage() {
  return (
    <Suspense>
      <Rider />
    </Suspense>
  );
}

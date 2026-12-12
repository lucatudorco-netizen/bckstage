"use client";
import { Suspense, useEffect, useState } from "react";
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
  const params = useSearchParams();
  const fromProfile = params.get("from") === "profile";
  const updating = useUpdateWindow(params.get("updating") === "1");
  const profile = useProfile(updating ? UPDATE_POLL_MS : false);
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
          {updating ? (
            <p aria-live="polite" className="-mt-3 text-subhead text-dim">
              {copy.updating}
            </p>
          ) : null}
          <PersonaSheetView profile={profile.data} persona={persona} reveal={!fromProfile} />
        </div>
      )}
    </Screen>
  );
}

/**
 * Saving the answers after the analysis finished rewrites the rider in the background
 * (the API doesn't return that job's id yet), so keep reading it for a short while.
 */
const UPDATE_POLL_MS = 1500;
const UPDATE_WINDOW_MS = 12_000;

function useUpdateWindow(requested: boolean) {
  const [open, setOpen] = useState(requested);
  useEffect(() => {
    if (!requested) return;
    const t = setTimeout(() => setOpen(false), UPDATE_WINDOW_MS);
    return () => clearTimeout(t);
  }, [requested]);
  return requested && open;
}

export default function RiderPage() {
  return (
    <Suspense>
      <Rider />
    </Suspense>
  );
}

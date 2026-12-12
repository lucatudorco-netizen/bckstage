"use client";
import { useState } from "react";
import { Button, ErrorState, NavBar, Screen, Skeleton } from "@/components/app";
import { INVITE_FORM_ID, InviteForm } from "@/components/label/InviteForm";
import { InviteList, InviteListSkeleton } from "@/components/label/InviteList";
import { SeatsSummary } from "@/components/label/Seats";
import { loadErrorMessage } from "@/components/label/ui";
import { useInvites, useRoster } from "@/lib/queries";

/** Seats and invites: how many seats are used, a new invite link, past invites. */
export default function SeatsPage() {
  const roster = useRoster();
  const invites = useInvites();
  const [creating, setCreating] = useState(false);
  const org = roster.data?.org;
  const full = org ? org.used >= org.seats : false;

  return (
    <Screen
      className="gap-6"
      bottom={
        org ? (
          <Button type="submit" form={INVITE_FORM_ID} disabled={creating || full}>
            {creating ? "Se creează linkul…" : full ? "Nu mai ai locuri libere" : "Creează link de invitație"}
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-1">
        <NavBar back="/label" />
        <h1 className="px-1 pt-1 text-title1 font-bold tracking-title">Locuri și invitații</h1>
      </div>

      {roster.isError && invites.isError ? (
        <ErrorState
          message={loadErrorMessage(roster.error)}
          onRetry={() => {
            roster.refetch();
            invites.refetch();
          }}
        />
      ) : roster.isPending ? (
        <>
          <Skeleton className="h-[132px]" />
          <Skeleton className="h-[260px]" />
        </>
      ) : roster.isError ? (
        <ErrorState message={`Locurile nu s-au încărcat. ${loadErrorMessage(roster.error)}`} onRetry={() => roster.refetch()} />
      ) : (
        <>
          <SeatsSummary org={roster.data.org} />
          <InviteForm labelName={roster.data.org.name} onPendingChange={setCreating} />
        </>
      )}

      {invites.isPending ? (
        <InviteListSkeleton />
      ) : invites.isError ? (
        roster.isError ? null : <ErrorState message={`Invitațiile nu s-au încărcat. ${loadErrorMessage(invites.error)}`} onRetry={() => invites.refetch()} />
      ) : (
        <InviteList invites={invites.data} />
      )}
    </Screen>
  );
}

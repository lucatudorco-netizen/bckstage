"use client";

import { ErrorState, LargeTitle, Screen } from "@/components/app";
import { AppGroup } from "@/components/profile/AppGroup";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { AccountsGroup } from "@/components/profile/ProfileLists";
import { ProfileSkeleton } from "@/components/profile/ProfileSkeleton";
import { RiderCard } from "@/components/profile/RiderCard";
import { useMe, useProfile } from "@/lib/queries";

export default function ProfilePage() {
  const profile = useProfile();
  const me = useMe();

  if (profile.isPending) {
    return (
      <Screen tabs>
        <ProfileSkeleton />
      </Screen>
    );
  }

  if (profile.error) {
    return (
      <Screen tabs>
        <LargeTitle title="Profil" />
        <ErrorState message={profile.error.message} onRetry={() => void profile.refetch()} />
        <AppGroup email={me.data?.user?.email ?? null} />
      </Screen>
    );
  }

  const { artist, persona, accounts } = profile.data;
  return (
    <Screen tabs className="gap-6">
      <div className="flex w-full flex-col gap-6 lg:mx-auto lg:max-w-[640px]">
        <ProfileHeader artist={artist} />
        <RiderCard persona={persona} />
        <AccountsGroup accounts={accounts} />
        <AppGroup email={me.data?.user?.email ?? null} />
      </div>
    </Screen>
  );
}

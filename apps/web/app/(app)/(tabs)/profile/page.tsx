"use client";

import { ErrorState, LargeTitle, Screen } from "@/components/app";
import { AppGroup } from "@/components/profile/AppGroup";
import { NotificationsSection } from "@/components/profile/NotificationsSection";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { AccountsGroup, DataGapsGroup, LearnedGroup } from "@/components/profile/ProfileLists";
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

  const { artist, persona, accounts, dataGaps, preferences } = profile.data;
  return (
    <Screen tabs className="gap-6">
      <ProfileHeader artist={artist} />
      <RiderCard persona={persona} />
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="flex flex-col gap-6">
          <AccountsGroup accounts={accounts} />
          <DataGapsGroup gaps={dataGaps} accounts={accounts} />
        </div>
        <div className="flex flex-col gap-6">
          <LearnedGroup preferences={preferences} />
          <NotificationsSection />
          <AppGroup email={me.data?.user?.email ?? null} />
        </div>
      </div>
    </Screen>
  );
}

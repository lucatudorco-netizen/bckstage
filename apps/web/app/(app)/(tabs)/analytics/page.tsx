"use client";

import { ErrorState, LargeTitle, Screen } from "@/components/app";
import { AnalyticsSkeleton } from "@/components/analytics/AnalyticsSkeleton";
import { AnalyticsView } from "@/components/analytics/AnalyticsView";
import { useAnalytics } from "@/lib/queries";

/** Analytics (plan/01 Flow 5): precomputed every morning at 06:00. */
export default function AnalyticsPage() {
  const { data, error, isPending, refetch } = useAnalytics();
  return (
    <Screen tabs className="gap-7">
      {isPending ? (
        <AnalyticsSkeleton />
      ) : error ? (
        <>
          <LargeTitle title="Statistici" />
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        </>
      ) : (
        <AnalyticsView data={data} />
      )}
    </Screen>
  );
}

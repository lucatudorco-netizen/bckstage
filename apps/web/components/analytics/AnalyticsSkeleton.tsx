import { Skeleton } from "@/components/app";

/** Loading layout that matches the Analytics screen. */
export function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true" aria-label="Se încarcă statisticile">
      <Skeleton className="h-10 w-44 rounded-xl" />
      <Skeleton className="h-4 w-56 rounded-full" />
      <Skeleton className="mt-3 h-6 w-24 rounded-full" />
      <Skeleton className="h-11 rounded-button" />
      <div className="flex gap-2">
        {["w-[72px]", "w-[92px]", "w-[76px]", "w-[84px]"].map((w) => (
          <Skeleton key={w} className={`h-9 rounded-full ${w}`} />
        ))}
      </div>
      <Skeleton className="h-[300px]" />
      <Skeleton className="h-36" />
    </div>
  );
}

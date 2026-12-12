import { Skeleton } from "@/components/app";

/** Loading layout that matches the Profile screen. */
export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true" aria-label="Se încarcă profilul">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-52 rounded-xl" />
          <Skeleton className="h-5 w-32 rounded-full" />
        </div>
        <Skeleton className="size-16 rounded-full" />
      </div>
      <Skeleton className="mt-2 h-32" />
      <Skeleton className="mt-4 h-[260px]" />
      <Skeleton className="h-28" />
    </div>
  );
}

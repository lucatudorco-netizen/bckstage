import { Skeleton } from "@/components/app";

export function ProfileSkeleton() {
  return (
    <div className="flex w-full flex-col gap-6 pt-4 lg:mx-auto lg:max-w-[640px]" aria-busy="true" aria-label="Se încarcă profilul">
      <div className="flex flex-col items-center gap-3">
        <Skeleton className="size-28 rounded-full" />
        <Skeleton className="h-10 w-52 rounded-xl" />
        <Skeleton className="h-5 w-32 rounded-full" />
      </div>
      <Skeleton className="h-32" />
      <Skeleton className="h-[260px]" />
      <Skeleton className="h-28" />
    </div>
  );
}

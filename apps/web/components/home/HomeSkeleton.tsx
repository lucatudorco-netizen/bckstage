import { Skeleton } from "@/components/app";

/** Same shape as the loaded Home, so nothing jumps when data arrives. */
export function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Se încarcă">
      <Skeleton className="h-9 rounded-inner" />
      <Skeleton className="h-[228px]" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-[116px]" />
        <Skeleton className="h-[116px]" />
        <Skeleton className="col-span-2 h-[116px]" />
      </div>
      <Skeleton className="h-[124px]" />
    </div>
  );
}

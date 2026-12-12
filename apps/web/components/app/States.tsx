import { cn } from "@/lib/utils";
import { Mascot } from "./Mascot";

/** Loading placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-card bg-card", className)} />;
}

/** Generic screen skeleton: title + a few blocks. */
export function ScreenSkeleton({ blocks = 3 }: { blocks?: number }) {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy="true" aria-label="Se încarcă">
      <Skeleton className="h-4 w-32 rounded-full" />
      <Skeleton className="h-9 w-48 rounded-xl" />
      {Array.from({ length: blocks }, (_, i) => (
        <Skeleton key={i} className={i === 0 ? "h-44" : "h-28"} />
      ))}
    </div>
  );
}

/** Empty state: an invitation to act, with the mascot. */
export function EmptyState({ title, body, action, pose = "idle", className }: { title: string; body?: string; action?: React.ReactNode; pose?: "idle" | "playing" | "off"; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-4 px-6 py-10 text-center", className)}>
      <Mascot pose={pose} size={88} />
      <div className="flex flex-col gap-1.5">
        <h2 className="text-title3 font-semibold tracking-sub">{title}</h2>
        {body ? <p className="text-subhead text-muted">{body}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Error state: says what happened and what to do. Never apologises. */
export function ErrorState({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 rounded-card bg-card px-6 py-8 text-center", className)}>
      <p className="text-body font-semibold">Nu s-a încărcat</p>
      <p className="text-subhead text-muted">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-1 h-10 rounded-full bg-raised px-5 text-subhead font-semibold active:scale-[0.97]">
          Încearcă din nou
        </button>
      ) : null}
    </div>
  );
}

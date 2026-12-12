import { cn } from "@/lib/utils";

/**
 * The speaker mascot (plan/07 §5). No name, no face. Three poses:
 * idle (plain), playing (subtle sound rings), off (dimmed).
 */
export function Mascot({ pose = "idle", size = 96, className }: { pose?: "idle" | "playing" | "off"; size?: number; className?: string }) {
  return (
    <span className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size * 1.19 }} aria-hidden="true">
      {pose === "playing" ? (
        <>
          <span className="absolute inset-[-12%] animate-ping rounded-full border border-fg/25 [animation-duration:2.4s]" />
          <span className="absolute inset-[-28%] animate-ping rounded-full border border-fg/10 [animation-delay:0.6s] [animation-duration:2.4s]" />
        </>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mascot/speaker-line.png" alt="" className={cn("relative h-full w-full object-contain", pose === "off" && "opacity-35")} />
    </span>
  );
}

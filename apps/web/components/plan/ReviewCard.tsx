"use client";
import { forwardRef, useEffect, useImperativeHandle } from "react";
import { ChevronRight } from "lucide-react";
import type { PlannedPost } from "@bckstage/core/contracts";
import { Pill } from "@/components/app/Card";
import { platforms } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatLabel, namePlatforms, whenLabel } from "./labels";
import { useSwipe, type SwipeDir } from "./useSwipe";

export type ReviewCardHandle = { fly: (dir: SwipeDir) => void };

type Props = {
  post: PlannedPost;
  depth: 0 | 1;
  onSwipe: (dir: SwipeDir) => void;
  onMore: () => void;
  resetKey: number;
};

export const ReviewCard = forwardRef<ReviewCardHandle, Props>(function ReviewCard({ post, depth, onSwipe, onMore, resetKey }, ref) {
  const { style, lean, fly, reset, handlers } = useSwipe(onSwipe);
  useImperativeHandle(ref, () => ({ fly }), [fly]);
  useEffect(() => {
    if (resetKey) reset();
  }, [resetKey, reset]);

  const top = depth === 0;
  return (
    <article
      aria-hidden={!top}
      aria-label={top ? `${post.title}. Glisează la dreapta ca să aprobi, la stânga ca să refuzi.` : undefined}
      {...(top ? handlers : {})}
      style={top ? { ...style, touchAction: "none" } : undefined}
      className={cn(
        "absolute inset-0 flex select-none flex-col gap-4 overflow-hidden rounded-card bg-card p-5",
        top ? "z-10 cursor-grab active:cursor-grabbing" : "pointer-events-none z-0 translate-y-3 scale-[0.95] bg-raised opacity-60 transition-[transform,opacity] duration-300",
      )}
    >
      {top ? <Stamp lean={lean} /> : null}

      <div className="flex items-center justify-between gap-3">
        <span className="text-subhead font-semibold tabular-nums">{whenLabel(post.date, post.time)}</span>
        <span className="truncate text-footnote text-dim">{platforms(post.platforms)}</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-3">
        <Pill>{formatLabel(post.format)}</Pill>
        <h2 className="line-clamp-4 text-title1 font-bold tracking-title text-pretty">{namePlatforms(post.title)}</h2>
        {post.caption ? (
          <p className="line-clamp-3 text-body text-muted text-pretty">
            „{post.caption}”
            {post.hashtags.length ? <span className="text-dim"> {post.hashtags.slice(0, 2).join(" ")}</span> : null}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onMore}
        tabIndex={top ? 0 : -1}
        onPointerDown={(e) => e.stopPropagation()}
        className="-mx-1 flex min-h-12 items-center justify-between rounded-inner bg-raised px-4 text-subhead font-semibold active:opacity-70"
      >
        Ce filmezi și de ce
        <ChevronRight aria-hidden="true" className="size-4 text-dim" />
      </button>
    </article>
  );
});

function Stamp({ lean }: { lean: number }) {
  const right = lean > 0;
  const o = Math.min(1, Math.abs(lean) * 1.2);
  if (o < 0.05) return null;
  return (
    <span
      aria-hidden="true"
      style={{ opacity: o }}
      className={cn(
        "pointer-events-none absolute top-5 z-20 rounded-full px-3.5 py-1.5 text-subhead font-bold tracking-sub",
        right ? "left-5 bg-fg text-bg" : "right-5 border-2 border-fg text-fg",
      )}
    >
      {right ? "Aprobă" : "Nu"}
    </span>
  );
}

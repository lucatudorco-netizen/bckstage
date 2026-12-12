"use client";
import { forwardRef, useEffect, useImperativeHandle } from "react";
import type { DataRef, PlannedPost } from "@bckstage/core/contracts";
import { Pill } from "@/components/app/Card";
import { platforms, shortDate, sourceLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatLabel, namePlatforms, whenLabel } from "./labels";
import { useSwipe, type SwipeDir } from "./useSwipe";

export type ReviewCardHandle = { fly: (dir: SwipeDir) => void };

type Props = {
  post: PlannedPost;
  /** 0 = the card on top (draggable), 1 = the one peeking behind. */
  depth: 0 | 1;
  onSwipe: (dir: SwipeDir) => void;
  onMore: () => void;
  /** Changes when the card should come back (the artist cancelled the reject sheet). */
  resetKey: number;
};

/** One proposed post, filling the screen: swipe right to accept, left to reject. */
export const ReviewCard = forwardRef<ReviewCardHandle, Props>(function ReviewCard({ post, depth, onSwipe, onMore, resetKey }, ref) {
  const { style, lean, fly, reset, handlers } = useSwipe(onSwipe);
  useImperativeHandle(ref, () => ({ fly }), [fly]);
  useEffect(() => {
    if (resetKey) reset();
  }, [resetKey, reset]);

  const top = depth === 0;
  const ref0 = post.why.dataRefs[0];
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

      <div className="flex items-baseline justify-between gap-3">
        <span className="text-subhead font-semibold tabular-nums">{whenLabel(post.date, post.time)}</span>
        <span className="truncate text-footnote text-dim">{platforms(post.platforms)}</span>
      </div>

      <div className="flex flex-col gap-3">
        <Pill>{formatLabel(post.format)}</Pill>
        <h2 className="line-clamp-4 text-large-title font-bold tracking-title text-pretty">{namePlatforms(post.title)}</h2>
      </div>

      {post.script ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-footnote font-semibold text-dim">Ce filmezi</h3>
          <p className="line-clamp-2 text-body text-muted text-pretty">{namePlatforms(post.script)}</p>
          <button type="button" onClick={onMore} tabIndex={top ? 0 : -1} className="-my-2 flex min-h-11 items-center self-start text-subhead font-semibold active:opacity-60">
            Mai mult
          </button>
        </div>
      ) : null}

      {post.caption ? (
        <div className="flex min-h-0 flex-col gap-1 overflow-hidden">
          <h3 className="text-footnote font-semibold text-dim">Caption</h3>
          <p className="line-clamp-2 text-body text-fg text-pretty">
            {post.caption}
            {post.hashtags.length ? <span className="text-dim"> {post.hashtags.slice(0, 3).join(" ")}</span> : null}
          </p>
        </div>
      ) : null}

      <div className="mt-auto flex flex-col gap-2 border-t border-raised pt-4">
        <h3 className="text-footnote font-semibold text-dim">De ce</h3>
        {post.why.text ? <p className="line-clamp-2 text-subhead text-muted text-pretty">{namePlatforms(post.why.text)}</p> : null}
        {ref0 ? <DataChip dataRef={ref0} /> : null}
      </div>
    </article>
  );
});

/** "Aprobă" / "Nu" label that fades in as the card leans. */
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

function DataChip({ dataRef }: { dataRef: DataRef }) {
  const src = refSource(dataRef);
  return (
    <span className="inline-flex max-w-full self-start truncate rounded-full border border-line px-2.5 py-1 text-caption font-medium text-muted tabular-nums">
      <span className="truncate">{namePlatforms(dataRef.label)}</span>
      {src ? <span className="shrink-0 text-dim">&nbsp;· {src}</span> : null}
    </span>
  );
}

/** "TikTok · 12 dec.", "Simulat", or null when the ref doesn't say where its number comes from. */
function refSource(ref: DataRef): string | null {
  if (!ref.source) return null;
  if (ref.source === "demo") return "Simulat";
  return ref.capturedAt ? `${sourceLabel(ref.source)} · ${shortDate(ref.capturedAt)}` : sourceLabel(ref.source);
}

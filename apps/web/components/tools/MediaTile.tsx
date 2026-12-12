"use client";

import { useState } from "react";
import Link from "next/link";
import type { Media } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { KIND_LABEL, duration, isVideo } from "./lib";

/** First frame of a video (or the image itself), filling its box. */
export function MediaPreview({ media, className, onDuration }: { media: Media; className?: string; onDuration?: (sec: number) => void }) {
  const src = api.mediaUrl(media.id);
  if (isVideo(media)) {
    return (
      <video
        src={`${src}#t=0.1`}
        preload="metadata"
        muted
        playsInline
        tabIndex={-1}
        aria-hidden="true"
        onLoadedMetadata={(e) => onDuration?.(e.currentTarget.duration)}
        className={cn("pointer-events-none size-full object-cover", className)}
      />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" className={cn("size-full object-cover", className)} />;
}

/** Library tile: thumbnail, kind label and duration. A link for videos, a button for covers. */
export function MediaTile({ media, href, onClick, className }: { media: Media; href?: string; onClick?: () => void; className?: string }) {
  const [probed, setProbed] = useState<number | null>(null);
  const sec = media.durationSec ?? probed;
  const kind = media.kind === "cover" || media.aiGenerated ? "Copertă AI" : KIND_LABEL[media.kind];
  const label = `${kind}${media.aiGenerated || media.kind === "cover" ? ", făcută cu AI" : ""}${sec ? `, ${duration(sec)}` : ""}`;
  const inner = (
    <>
      <MediaPreview media={media} onDuration={(d) => Number.isFinite(d) && setProbed(d)} />
      <span className="absolute top-1.5 left-1.5 rounded-full bg-bg/70 px-2 py-0.5 text-caption font-medium text-fg">{kind}</span>
      {isVideo(media) && sec ? (
        <span className="absolute right-1.5 bottom-1.5 rounded-full bg-bg/70 px-2 py-0.5 text-caption font-medium text-fg tabular-nums">{duration(sec)}</span>
      ) : null}
    </>
  );
  const cls = cn("relative block aspect-square overflow-hidden rounded-inner bg-card transition-transform active:scale-[0.97]", className);
  if (href) return <Link href={href} aria-label={`Editează: ${label}`} className={cls}>{inner}</Link>;
  return (
    <button type="button" aria-label={`Vezi: ${label}`} onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

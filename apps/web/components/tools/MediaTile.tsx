"use client";

import { useState } from "react";
import Link from "next/link";
import type { Media } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { KIND_LABEL, duration, isVideo } from "./lib";

export function MediaPreview({ media, className, onDuration }: { media: Media; className?: string; onDuration?: (sec: number) => void }) {
  const src = api.mediaUrl(media.id);
  if (isVideo(media) && media.thumbUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={media.thumbUrl} alt="" loading="lazy" className={cn("size-full object-cover", className)} />;
  }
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

export function MediaTile({ media, href, onClick, className }: { media: Media; href?: string; onClick?: () => void; className?: string }) {
  const [probed, setProbed] = useState<number | null>(null);
  const sec = media.durationSec ?? probed;
  const kind = media.kind === "archive" ? (media.label?.split(" · ")[0] ?? KIND_LABEL.archive) : KIND_LABEL[media.kind];
  const title = media.title ?? null;
  const label = `${title ?? kind}${sec ? `, ${duration(sec)}` : ""}`;
  const inner = (
    <>
      <MediaPreview media={media} onDuration={(d) => Number.isFinite(d) && setProbed(d)} />
      <span className="absolute top-1.5 left-1.5 max-w-[calc(100%-12px)] truncate rounded-full bg-bg/70 px-2 py-0.5 text-caption font-medium text-fg">{kind}</span>
      {title ? (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg/90 to-transparent px-2 pt-6 pb-1.5 text-left">
          <span className="line-clamp-2 text-caption font-semibold leading-tight text-fg">{title}</span>
        </span>
      ) : isVideo(media) && sec ? (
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

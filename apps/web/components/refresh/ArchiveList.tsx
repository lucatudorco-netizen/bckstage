"use client";

import { Check, Film } from "lucide-react";
import type { ArchiveItem, ArchiveSource } from "@bckstage/core/contracts";
import { Dot, SourceBadge } from "@/components/app";
import { sharedSource } from "@/components/analytics/sharedSource";
import { duration } from "@/components/tools/lib";
import { api } from "@/lib/api-client";
import { compact } from "@/lib/format";
import { cn } from "@/lib/utils";

export const ARCHIVE_SOURCE_LABEL: Record<ArchiveSource, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  upload: "Your upload",
};

type Props = {
  items: ArchiveItem[];
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
};

/** The artist's existing videos. Ready ones can be picked as sources for new clips. */
export function ArchiveList({ items, selected, onToggle }: Props) {
  const withViews = items.flatMap((i) => (i.views ? [i.views] : []));
  const shared = sharedSource(withViews);
  return (
    <div className="flex flex-col gap-2">
      <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
        {items.map((item) => (
          <ArchiveRow key={item.id} item={item} checked={selected.has(item.id)} onToggle={() => onToggle(item.id)} showSource={!shared} />
        ))}
      </ul>
      {shared ? <SourceBadge source={shared.source} capturedAt={shared.capturedAt} className="px-4" /> : null}
    </div>
  );
}

function ArchiveRow({ item, checked, onToggle, showSource }: { item: ArchiveItem; checked: boolean; onToggle: () => void; showSource: boolean }) {
  const ready = item.status === "ready";
  const meta = [ARCHIVE_SOURCE_LABEL[item.source], item.durationSec ? duration(item.durationSec) : null, item.views ? `${compact(item.views.value)} views` : null]
    .filter(Boolean)
    .join(" · ");
  const body = (
    <>
      <Thumb item={item} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="line-clamp-2 text-subhead font-semibold tracking-sub">{item.title}</span>
        <span className="truncate text-footnote text-dim tabular-nums">{meta}</span>
        {showSource && item.views ? <SourceBadge source={item.views.source} capturedAt={item.views.capturedAt} /> : null}
        {ready ? null : <StatusLine status={item.status} />}
      </span>
      {ready ? <Checkmark checked={checked} /> : null}
    </>
  );
  const cls = "flex min-h-[76px] w-full items-center gap-3 px-4 py-3";
  return (
    <li>
      {ready ? (
        <button type="button" role="checkbox" aria-checked={checked} onClick={onToggle} className={cn(cls, "active:bg-raised")}>
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

function StatusLine({ status }: { status: ArchiveItem["status"] }) {
  if (status === "failed") {
    return (
      <span className="flex items-center gap-1.5 text-footnote text-bad">
        <Dot tone="bad" />
        Couldn&apos;t save this one
      </span>
    );
  }
  return <span className="text-footnote text-muted">{status === "downloading" ? "Saving to your archive…" : "Listed, not saved yet"}</span>;
}

function Checkmark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150",
        checked ? "border-fg bg-fg" : "border-line",
      )}
    >
      {checked ? <Check className="size-3.5 text-bg" strokeWidth={3} /> : null}
    </span>
  );
}

/** Thumbnail from the platform, the first frame of an upload, or a plain tile. */
function Thumb({ item }: { item: ArchiveItem }) {
  const cls = "relative h-12 w-[72px] shrink-0 overflow-hidden rounded-[8px] bg-raised";
  if (item.thumbUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.thumbUrl} alt="" loading="lazy" className={cn(cls, "object-cover")} />;
  }
  if (item.mediaId) {
    return (
      <span className={cls}>
        <video src={`${api.mediaUrl(item.mediaId)}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" className="pointer-events-none size-full object-cover" />
      </span>
    );
  }
  return (
    <span className={cn(cls, "flex items-center justify-center")}>
      <Film className="size-5 text-line" strokeWidth={1.6} aria-hidden="true" />
    </span>
  );
}

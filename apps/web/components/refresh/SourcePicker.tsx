"use client";

import { Check } from "lucide-react";
import type { Media } from "@bckstage/core/contracts";
import { MediaPreview } from "@/components/tools/MediaTile";
import { duration } from "@/components/tools/lib";
import { cn } from "@/lib/utils";

export const MAX_SOURCES = 5;

/** The artist's own videos (not the clips the app made), most viewed first. */
export const originals = (media: Media[]) =>
  media
    .filter((m) => m.mime.startsWith("video/") && (m.kind === "archive" || m.kind === "raw"))
    .sort((a, b) => (b.views?.value ?? 0) - (a.views?.value ?? 0));

type Props = { items: Media[]; selected: string[]; onToggle: (id: string) => void };

/** Gallery grid with up to 5 picks; each tile says what the clip is. */
export function SourcePicker({ items, selected, onToggle }: Props) {
  const full = selected.length >= MAX_SOURCES;
  return (
    <ul className="grid grid-cols-3 gap-2 lg:grid-cols-5">
      {items.map((m) => {
        const order = selected.indexOf(m.id);
        const on = order >= 0;
        return (
          <li key={m.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={on}
              aria-label={m.title ?? "Video"}
              disabled={!on && full}
              onClick={() => onToggle(m.id)}
              className={cn(
                "relative block aspect-[3/4] w-full overflow-hidden rounded-inner bg-card text-left transition-[transform,opacity] active:scale-[0.97] disabled:opacity-40",
                on && "ring-2 ring-fg",
              )}
            >
              <MediaPreview media={m} />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full border-[1.5px] text-caption font-bold",
                  on ? "border-fg bg-fg text-bg" : "border-fg/70 bg-bg/40",
                )}
              >
                {on ? (selected.length > 1 ? order + 1 : <Check className="size-3.5" strokeWidth={3} />) : null}
              </span>
              <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-gradient-to-t from-bg/95 via-bg/60 to-transparent px-2 pt-8 pb-1.5">
                <span className="line-clamp-2 text-caption font-semibold leading-tight text-fg">{m.title ?? "Video-ul tău"}</span>
                <span className="truncate text-[11px] leading-tight text-muted tabular-nums">
                  {[m.label?.split(" · ")[0], m.durationSec ? duration(m.durationSec) : null].filter(Boolean).join(" · ")}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

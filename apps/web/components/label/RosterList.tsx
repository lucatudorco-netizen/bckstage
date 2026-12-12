"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { RosterArtist } from "@bckstage/core/contracts";
import { Dot, SourceBadge } from "@/components/app";
import { compact, deltaPct, sourceLine } from "@/lib/format";
import { cn } from "@/lib/utils";
import { consistencyLine, goalStatus, isLowConsistency, keyStat, sharedSource, SORT_OPTIONS, sortRoster, type SortKey } from "./roster";
import { SegmentedControl } from "./SegmentedControl";
import { deltaTone } from "./ui";

/** Every artist on the roster, sortable, each row opening the read-only detail. */
export function RosterList({ artists }: { artists: RosterArtist[] }) {
  const [sort, setSort] = useState<SortKey>("momentum");
  const sorted = useMemo(() => sortRoster(artists, sort), [artists, sort]);
  const shared = sharedSource(artists.map((a) => keyStat(a)?.metric));
  const keyLabel = artists[0] ? (keyStat(artists[0])?.label ?? "Key metric") : "Key metric";

  return (
    <section aria-labelledby="roster-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="roster-title" className="text-title3 font-semibold tracking-sub">
          Roster
        </h2>
        <span className="text-footnote text-dim tabular-nums">
          {artists.length === 1 ? "1 artist" : `${artists.length} artists`} · {keyLabel}
        </span>
      </div>
      <SegmentedControl label="Sort roster by" value={sort} options={SORT_OPTIONS} onChange={setSort} />
      <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
        {sorted.map((a) => (
          <li key={a.artist.id}>
            <RosterRow entry={a} showSource={!shared} />
          </li>
        ))}
      </ul>
      <p className="px-1 text-caption text-dim text-pretty">
        {keyLabel} with the change over 7 days{shared ? ` (${sourceLine(shared)})` : ""}. Posting counts cover the last 30 days.
      </p>
    </section>
  );
}

function RosterRow({ entry, showSource }: { entry: RosterArtist; showSource: boolean }) {
  const { artist, consistency, goal } = entry;
  const stat = keyStat(entry);
  const metric = stat?.metric ?? null;
  const delta = metric ? deltaPct(metric.delta7d) : null;
  const low = isLowConsistency(consistency);

  return (
    <Link href={`/label/artists/${artist.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-raised">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-body font-semibold">{artist.name}</span>
          <span className="shrink-0 text-body font-semibold tabular-nums">{metric ? compact(metric.value) : "No data"}</span>
        </span>
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-footnote text-dim">{artist.genre}</span>
          {metric ? (
            <span className={cn("shrink-0 text-footnote tabular-nums", deltaTone(metric.delta7d))}>{delta ?? "No change data"}</span>
          ) : (
            <span className="shrink-0 text-footnote text-dim">{stat?.missingMessage ? "Missing" : "No data yet"}</span>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 text-footnote text-muted">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            {low ? <Dot tone="bad" /> : null}
            {consistencyLine(consistency)}
            {low ? <span className="sr-only">, low</span> : null}
          </span>
          <span aria-hidden="true" className="text-dim">
            ·
          </span>
          <span className="tabular-nums">{goalStatus(goal)}</span>
        </span>
        {showSource && metric ? <SourceBadge source={metric.source} capturedAt={metric.capturedAt} /> : null}
      </div>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-dim" strokeWidth={2.4} />
    </Link>
  );
}

import type { Analytics } from "@bckstage/core/contracts";
import { ArrowUpRight, Disc3 } from "lucide-react";
import { SourceBadge } from "@/components/app";
import { compact, deltaPct, full, PLATFORM_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { sharedSource } from "./sharedSource";

const METRIC_LABEL: Record<string, string> = { streams: "stream-uri", song_streams: "stream-uri", views: "vizualizări", plays: "ascultări" };

type Song = NonNullable<Analytics["topSongs"]>[number];

/** How many songs we list under the #1 card. */
const MAX_ROWS = 4;

/** "Best songs": the #1 song big, with its cover, then #2–#5 as compact rows. */
export function TopSongs({ songs }: { songs: Song[] }) {
  const [top, ...rest] = songs;
  if (!top) return null;
  const others = rest.slice(0, MAX_ROWS);
  const shared = others.length ? sharedSource(others) : null;
  return (
    <div className="flex flex-col gap-3">
      <TopSongCard song={top} />
      {others.length ? (
        <div className="flex flex-col gap-2">
          <ol className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
            {others.map((song, i) => (
              <SongRow
                key={`${song.title}:${song.platform}`}
                song={song}
                rank={i + 2}
                showSource={!shared}
              />
            ))}
          </ol>
          {shared ? <SourceBadge {...shared} className="px-4" /> : null}
        </div>
      ) : null}
    </div>
  );
}

function TopSongCard({ song }: { song: Song }) {
  const delta = deltaPct(song.delta7d);
  const body = (
    <>
      {song.coverUrl ? (
        <Cover song={song} className="aspect-square w-full" />
      ) : null}
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-start gap-3">
          {song.coverUrl ? null : (
            <Cover song={song} className="size-20 rounded-inner" />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-footnote font-semibold text-dim">Piesa ta nr. 1</p>
            <h3 className="truncate text-title2 font-bold tracking-title">
              {song.title}
            </h3>
            {song.releaseTitle && song.releaseTitle !== song.title ? (
              <p className="truncate text-subhead text-muted">
                De pe {song.releaseTitle}
              </p>
            ) : null}
          </div>
          {song.url ? (
            <ArrowUpRight
              className="mt-1 size-5 shrink-0 text-dim"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <p className="flex items-baseline gap-2">
            <span
              className="text-large-title font-bold tracking-title tabular-nums"
              aria-label={full(song.value)}
            >
              {compact(song.value)}
            </span>
            <span className="text-subhead text-muted">
              {METRIC_LABEL[song.metric] ?? song.metric} pe {PLATFORM_LABEL[song.platform] ?? song.platform}
            </span>
          </p>
          <p className="text-footnote text-muted tabular-nums">
            {delta ? `${delta} în ultimele 7 zile` : "Încă nu avem schimbarea pe 7 zile"}
          </p>
          <SourceBadge source={song.source} capturedAt={song.capturedAt} />
        </div>
      </div>
    </>
  );
  const cls = "flex flex-col overflow-hidden rounded-card bg-card";
  if (!song.url) return <article className={cls}>{body}</article>;
  return (
    <a
      href={song.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Deschide ${song.title} pe ${PLATFORM_LABEL[song.platform] ?? song.platform}`}
      className={cn(cls, "transition-transform active:scale-[0.98]")}
    >
      {body}
    </a>
  );
}

function SongRow({
  song,
  rank,
  showSource,
}: {
  song: Song;
  rank: number;
  showSource: boolean;
}) {
  const delta = deltaPct(song.delta7d);
  const body = (
    <>
      <span className="w-4 shrink-0 text-center text-subhead font-semibold text-dim tabular-nums">
        {rank}
      </span>
      <Cover song={song} className="size-12 rounded-[8px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body font-semibold tracking-sub">
          {song.title}
        </span>
        <span className="truncate text-footnote text-dim">
          {PLATFORM_LABEL[song.platform] ?? song.platform}
          {song.releaseTitle && song.releaseTitle !== song.title
            ? ` · ${song.releaseTitle}`
            : ""}
        </span>
        {showSource ? (
          <SourceBadge source={song.source} capturedAt={song.capturedAt} />
        ) : null}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5 tabular-nums">
        <span className="text-body font-semibold">{compact(song.value)}</span>
        <span className="text-caption text-dim">
          {delta ? `${delta} 7 zile` : song.metric}
        </span>
      </span>
    </>
  );
  const cls = "flex min-h-[64px] items-center gap-3 px-4 py-3";
  return (
    <li>
      {song.url ? (
        <a
          href={song.url}
          target="_blank"
          rel="noreferrer"
          className={cn(cls, "active:bg-raised")}
        >
          {body}
        </a>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

/** Release artwork, or a plain neutral tile when we don't have it (never invented art). */
function Cover({ song, className }: { song: Song; className?: string }) {
  if (song.coverUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={song.coverUrl}
        alt=""
        loading="lazy"
        className={cn("shrink-0 bg-raised object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-raised",
        className,
      )}
    >
      <Disc3 className="size-1/3 max-h-8 max-w-8 text-line" strokeWidth={1.5} />
    </span>
  );
}

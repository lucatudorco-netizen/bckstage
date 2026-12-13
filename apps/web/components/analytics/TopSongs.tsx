import type { Analytics } from "@bckstage/core/contracts";
import { ArrowUpRight, Disc3 } from "lucide-react";
import { SourceBadge } from "@/components/app";
import { compact, deltaPct, full, PLATFORM_LABEL, shortSourceLine } from "@/lib/format";
import { cn } from "@/lib/utils";
import { sharedSource } from "./sharedSource";

const METRIC_LABEL: Record<string, string> = { streams: "stream-uri", song_streams: "stream-uri", views: "vizualizări", plays: "ascultări" };

type Song = NonNullable<Analytics["topSongs"]>[number];

const MAX_ROWS = 3;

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

/** The top song as one compact card: cover on the left, the figure and its source on the right. */
export function TopSongCard({ song }: { song: Song }) {
  const delta = deltaPct(song.delta7d);
  const body = (
    <>
      <Cover song={song} className="size-[104px] rounded-inner" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <p className="text-footnote font-semibold text-dim">Piesa ta nr. 1</p>
            <h3 className="truncate text-title3 font-bold tracking-title">{song.title}</h3>
          </div>
          {song.url ? <ArrowUpRight className="mt-1 size-4 shrink-0 text-dim" strokeWidth={2} aria-hidden="true" /> : null}
        </div>
        <p className="flex items-baseline gap-1.5">
          <span className="text-title2 font-bold tracking-title tabular-nums" aria-label={full(song.value)}>
            {compact(song.value)}
          </span>
          <span className="truncate text-footnote text-muted">
            {METRIC_LABEL[song.metric] ?? song.metric} pe {PLATFORM_LABEL[song.platform] ?? song.platform}
          </span>
        </p>
        {delta ? <p className="text-footnote text-ok tabular-nums">{delta} în 7 zile</p> : null}
        <p className="text-caption text-dim">{shortSourceLine(song)}</p>
      </div>
    </>
  );
  const cls = "flex items-center gap-4 rounded-card bg-card p-3 pr-4";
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

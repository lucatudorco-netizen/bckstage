import Link from "next/link";
import type { Roster } from "@bckstage/core/contracts";
import { compact, deltaPct, sourceLine } from "@/lib/format";
import { accelerationLabel, followersStat, sharedSource } from "./roster";
import { Sparkline } from "./Sparkline";
import { SourceBadge } from "@/components/app";
import { deltaTone } from "./ui";

const RADAR_SIZE = 3;

/** The top accelerating artists: where the marketing budget should go this week. */
export function BreakoutRadar({ roster }: { roster: Roster }) {
  const rows = roster.radar.slice(0, RADAR_SIZE).map((entry) => {
    const stats = roster.artists.find((a) => a.artist.id === entry.artist.id)?.stats ?? [];
    return { entry, stat: followersStat(stats) };
  });
  const shared = sharedSource(rows.map((r) => r.stat?.metric));

  return (
    <section aria-labelledby="radar-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 px-1">
        <h2 id="radar-title" className="text-title3 font-semibold tracking-sub">
          Breakout Radar
        </h2>
        <p className="text-footnote text-muted text-pretty">Cine crește mai repede ca de obicei săptămâna asta.</p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-card bg-card px-4 py-5 text-subhead text-muted text-pretty">
          Săptămâna asta toți cresc în ritmul lor obișnuit.
        </p>
      ) : (
        <>
          <ol className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
            {rows.map(({ entry, stat }, i) => {
              const metric = stat?.metric ?? null;
              const label = stat?.label ?? "Urmăritori";
              const delta = metric ? deltaPct(metric.delta7d) : null;
              return (
                <li key={entry.artist.id}>
                  <Link href={`/label/artists/${entry.artist.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-raised">
                    <span aria-hidden="true" className="w-3 shrink-0 self-start pt-[3px] text-subhead font-semibold text-dim tabular-nums">
                      {i + 1}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-body font-semibold">{entry.artist.name}</span>
                      <span className="text-subhead tabular-nums">{accelerationLabel(entry.acceleration)} mai repede ca de obicei</span>
                      {metric ? (
                        <span className="truncate text-footnote text-dim tabular-nums">
                          {label} {compact(metric.value)}
                          {delta ? (
                            <>
                              , <span className={deltaTone(metric.delta7d)}>{delta}</span>
                            </>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-footnote text-dim">{stat?.missingMessage ?? `Nu avem încă ${label.toLowerCase()}`}</span>
                      )}
                      {metric && !shared ? <SourceBadge source={metric.source} capturedAt={metric.capturedAt} className="pt-0.5" /> : null}
                    </div>
                    <Sparkline points={entry.series} label={`${entry.artist.name}, ${label.toLowerCase()} în 30 de zile`} width={80} />
                  </Link>
                </li>
              );
            })}
          </ol>
          <p className="px-1 text-caption text-dim text-pretty">
            Partea albă a liniei e săptămâna asta.{shared ? ` ${sourceLine(shared)}.` : ""}
          </p>
        </>
      )}
    </section>
  );
}

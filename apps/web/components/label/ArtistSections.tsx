import type { CalendarItem, Consistency, Goal, PlannedPostStatus, PostSummary, Stat } from "@bckstage/core/contracts";
import { Dot, ProgressBar, SourceBadge, StatTile } from "@/components/app";
import { compact, full, PLATFORM_LABEL, relativeDay, shortDate, sourceLine } from "@/lib/format";
import { addDays, todayIso } from "./dates";
import { consistencyRatio, goalDeadline, goalPercent, isLowConsistency, sharedSource } from "./roster";
import { cn } from "@/lib/utils";
import { count } from "./ui";

/** Section heading used down the artist detail. */
export function SectionTitle({ id, children, trailing }: { id: string; children: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1">
      <h2 id={id} className="text-title3 font-semibold tracking-sub">
        {children}
      </h2>
      {trailing ? <span className="text-footnote text-dim tabular-nums">{trailing}</span> : null}
    </div>
  );
}

// ---------- Stats

export function StatsGrid({ stats }: { stats: Stat[] }) {
  const shared = sharedSource(stats.map((s) => s.metric));
  return (
    <section aria-label="Cifre" className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s, i) => (
          <div key={s.key} className={cn("flex flex-col gap-1", stats.length % 2 === 1 && i === stats.length - 1 && "col-span-2")}>
            <StatTile label={s.label} metric={s.metric} missing={s.missingMessage ? "Nu avem încă cifra asta" : null} className="flex-1" />
            {!shared && s.metric ? <SourceBadge source={s.metric.source} capturedAt={s.metric.capturedAt} className="px-1" /> : null}
          </div>
        ))}
      </div>
      {shared ? <SourceBadge {...shared} className="px-1" /> : null}
    </section>
  );
}

// ---------- Goals

export function GoalsSection({ goals }: { goals: Goal[] }) {
  return (
    <section aria-labelledby="goals-title" className="flex flex-col gap-3">
      <SectionTitle id="goals-title">Obiective</SectionTitle>
      {goals.length === 0 ? (
        <p className="rounded-card bg-card px-4 py-5 text-subhead text-muted text-pretty">Artistul nu și-a setat încă obiective.</p>
      ) : (
        goals.map((g) => <GoalCard key={g.id} goal={g} />)
      )}
    </section>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const pct = goalPercent(goal);
  return (
    <article className="flex flex-col gap-2.5 rounded-card bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 text-subhead font-semibold text-pretty">{goal.title}</h3>
        <span className="shrink-0 text-footnote text-dim">{goalDeadline(goal)}</span>
      </div>
      {goal.current && pct !== null ? (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-title1 font-bold leading-none tracking-title tabular-nums">{Math.round(pct)}%</span>
            <span className="text-footnote text-dim tabular-nums">
              {full(goal.current.value)} din {full(goal.target)}
            </span>
          </div>
          <ProgressBar value={pct} label={`${goal.title}: ${Math.round(pct)}%`} />
        </>
      ) : (
        <p className="text-subhead text-muted">Nu avem încă cifra de acum, deci nu putem arăta progresul.</p>
      )}
      <div className="flex items-center justify-between gap-3">
        <GoalState status={goal.status} />
        {goal.current ? <SourceBadge source={goal.current.source} capturedAt={goal.current.capturedAt} /> : null}
      </div>
    </article>
  );
}

function GoalState({ status }: { status: Goal["status"] }) {
  if (status === "achieved")
    return (
      <span className="inline-flex items-center gap-1.5 text-footnote text-muted">
        <Dot tone="ok" /> Atins
      </span>
    );
  if (status === "missed")
    return (
      <span className="inline-flex items-center gap-1.5 text-footnote text-muted">
        <Dot tone="bad" /> Ratat
      </span>
    );
  return <span className="text-footnote text-muted">În curs</span>;
}

// ---------- Consistency

const STRIP_DAYS = 30;
type DayState = "posted" | "missed" | "planned" | "none";

function dayStates(calendar: CalendarItem[], today: string): { date: string; state: DayState }[] {
  const content = calendar.filter((c) => c.kind === "post" || c.kind === "missed");
  return Array.from({ length: STRIP_DAYS }, (_, i) => {
    const date = addDays(today, i - (STRIP_DAYS - 1));
    const items = content.filter((c) => c.date === date);
    const state: DayState = items.some((c) => c.kind === "missed")
      ? "missed"
      : items.some((c) => c.status === "posted")
        ? "posted"
        : items.length > 0
          ? "planned"
          : "none";
    return { date, state };
  });
}

export function ConsistencySection({ consistency, calendar }: { consistency: Consistency; calendar: CalendarItem[] }) {
  const today = todayIso();
  const days = dayStates(calendar, today);
  const ratio = consistencyRatio(consistency);
  const low = isLowConsistency(consistency);
  const postedDays = days.filter((d) => d.state === "posted").length;
  const missedDays = days.filter((d) => d.state === "missed").length;

  return (
    <section aria-labelledby="consistency-title" className="flex flex-col gap-3">
      <SectionTitle id="consistency-title" trailing="Ultimele 30 de zile">
        Regularitate
      </SectionTitle>
      <div className="flex flex-col gap-4 rounded-card bg-card p-4">
        <dl className="grid grid-cols-3 gap-3">
          <Figure label="Planificate" value={consistency.planned} />
          <Figure label="Publicate" value={consistency.posted} />
          <Figure label="Ratate" value={consistency.missed} flagged={consistency.missed > 0} />
        </dl>
        {ratio !== null ? (
          <p className="inline-flex items-center gap-1.5 text-footnote text-muted tabular-nums">
            {low ? <Dot tone="bad" /> : null}
            A publicat {Math.round(ratio * 100)}% din postările planificate{low ? ", sub 60%" : ""}
          </p>
        ) : (
          <p className="text-footnote text-muted">Nimic planificat în ultimele 30 de zile.</p>
        )}
        <div className="flex flex-col gap-2">
          <div
            role="img"
            aria-label={`Ultimele 30 de zile: a postat în ${count(postedDays, "zi", "zile")}, a ratat ${count(missedDays, "zi", "zile")}`}
            className="grid items-center"
            style={{ gridTemplateColumns: `repeat(${STRIP_DAYS}, minmax(0, 1fr))` }}
          >
            {days.map((d) => (
              <span key={d.date} className="flex h-3 items-center justify-center">
                <StripDot state={d.state} />
              </span>
            ))}
          </div>
          <div className="flex justify-between text-caption text-dim tabular-nums">
            <span>{shortDate(days[0]!.date)}</span>
            <span>Azi</span>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted" aria-label="Legendă">
          <li className="inline-flex items-center gap-1.5">
            <StripDot state="posted" /> Publicat
          </li>
          <li className="inline-flex items-center gap-1.5">
            <StripDot state="missed" /> Ratat
          </li>
          <li className="inline-flex items-center gap-1.5">
            <StripDot state="planned" /> Planificat
          </li>
          <li className="inline-flex items-center gap-1.5">
            <StripDot state="none" /> Fără postare
          </li>
        </ul>
      </div>
    </section>
  );
}

function Figure({ label, value, flagged = false }: { label: string; value: number; flagged?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="inline-flex items-center gap-1.5 text-footnote text-dim">
        {label}
        {flagged ? <Dot tone="bad" /> : null}
      </dt>
      <dd className="text-title2 font-bold tracking-title tabular-nums">{value}</dd>
    </div>
  );
}

function StripDot({ state }: { state: DayState }) {
  if (state === "posted") return <span aria-hidden="true" className="size-2 rounded-full bg-ok" />;
  if (state === "missed") return <span aria-hidden="true" className="size-2 rounded-full bg-bad" />;
  if (state === "planned") return <span aria-hidden="true" className="size-2 rounded-full border-[1.5px] border-muted" />;
  return <span aria-hidden="true" className="size-1 rounded-full bg-line" />;
}

// ---------- Upcoming posts

const STATUS_LABEL: Partial<Record<PlannedPostStatus, string>> = {
  pending_artist: "Așteaptă artistul",
  approved: "Aprobat",
  media_ready: "Video gata",
  publishing: "Se publică",
  posted: "Publicat",
  missed: "Ratat",
};

const UPCOMING_LIMIT = 6;

export function UpcomingSection({ calendar }: { calendar: CalendarItem[] }) {
  const today = todayIso();
  const upcoming = calendar.filter((c) => c.date >= today && (c.kind === "post" || c.kind === "deadline") && c.status !== "posted");
  const shown = upcoming.slice(0, UPCOMING_LIMIT);
  const more = upcoming.length - shown.length;

  return (
    <section aria-labelledby="upcoming-title" className="flex flex-col gap-3">
      <SectionTitle id="upcoming-title" trailing={upcoming.length > 0 ? `${upcoming.length} în 30 de zile` : undefined}>
        Urmează
      </SectionTitle>
      {shown.length === 0 ? (
        <p className="rounded-card bg-card px-4 py-5 text-subhead text-muted text-pretty">Nimic planificat în următoarele 30 de zile.</p>
      ) : (
        <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
          {shown.map((c) => (
            <li key={c.id} className="flex items-start gap-3 px-4 py-3">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-subhead text-pretty">{c.title}</span>
                <span className="text-footnote text-dim">
                  {relativeDay(c.date)}
                  {c.time ? `, ${c.time}` : ""}
                  {c.kind === "deadline" ? " · Termen" : ""}
                </span>
              </span>
              <span className="shrink-0 pt-0.5 text-footnote text-muted">{c.status ? (STATUS_LABEL[c.status] ?? "") : ""}</span>
            </li>
          ))}
        </ul>
      )}
      {more > 0 ? <p className="px-1 text-caption text-dim tabular-nums">Încă {more} în calendarul artistului.</p> : null}
    </section>
  );
}

// ---------- Recent posts

const RECENT_LIMIT = 5;

export function RecentPostsSection({ posts }: { posts: PostSummary[] }) {
  const recent = posts.slice(0, RECENT_LIMIT);
  const shared = sharedSource(recent.map((p) => ({ value: 0, source: p.source, capturedAt: p.capturedAt })));

  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-3">
      <SectionTitle id="recent-title">Postări recente</SectionTitle>
      {recent.length === 0 ? (
        <p className="rounded-card bg-card px-4 py-5 text-subhead text-muted text-pretty">Nicio postare publicată încă.</p>
      ) : (
        <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
          {recent.map((p) => (
            <li key={p.id} className="flex items-start gap-3 px-4 py-3">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-subhead">{p.caption.trim() && p.caption.trim() !== "—" ? p.caption : "Fără caption"}</span>
                <span className="text-footnote text-dim tabular-nums">
                  {PLATFORM_LABEL[p.platform] ?? p.platform}, {shortDate(p.postedAt)}
                  {p.likes !== null ? ` · ${compact(p.likes)} like-uri` : ""}
                  {p.comments !== null ? ` · ${compact(p.comments)} comentarii` : ""}
                </span>
                {!shared ? <SourceBadge source={p.source} capturedAt={p.capturedAt} /> : null}
              </span>
              <span className="shrink-0 pt-0.5 text-right">
                {p.views !== null ? (
                  <span className="flex flex-col">
                    <span className="text-subhead font-semibold tabular-nums">{compact(p.views)}</span>
                    <span className="text-caption text-dim">vizualizări</span>
                  </span>
                ) : (
                  <span className="text-footnote text-dim">Fără vizualizări</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {shared ? <p className="px-1 text-caption text-dim">{sourceLine(shared)}</p> : null}
    </section>
  );
}

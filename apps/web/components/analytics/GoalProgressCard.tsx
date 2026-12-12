import type { Goal } from "@bckstage/core/contracts";
import { Card, Dot, ProgressBar, SourceBadge } from "@/components/app";
import { full, shortDate } from "@/lib/format";

/** Where the artist stands against their goal. Says so when we don't have the current number. */
export function GoalProgressCard({ goal }: { goal: Goal }) {
  const pct = goal.current ? Math.round((goal.current.value / goal.target) * 100) : null;
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 text-subhead font-semibold text-pretty">{goal.title}</h3>
        <GoalStatus goal={goal} />
      </div>
      {goal.current && pct !== null ? (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-large-title font-bold leading-[1.05] tracking-title tabular-nums">{Math.min(pct, 999)}%</span>
            <span className="text-footnote text-dim tabular-nums">
              {full(goal.current.value)} of {full(goal.target)}
            </span>
          </div>
          <ProgressBar value={pct} label={`${goal.title}: ${pct}%`} />
          <SourceBadge source={goal.current.source} capturedAt={goal.current.capturedAt} />
        </>
      ) : (
        <p className="text-subhead text-muted">
          We don&apos;t have the current number for this goal yet, so we can&apos;t show progress. Target: {full(goal.target)}.
        </p>
      )}
    </Card>
  );
}

function GoalStatus({ goal }: { goal: Goal }) {
  if (goal.status === "achieved")
    return <span className="flex shrink-0 items-center gap-1.5 text-footnote text-muted"><Dot tone="ok" />Reached</span>;
  if (goal.status === "missed")
    return <span className="flex shrink-0 items-center gap-1.5 text-footnote text-muted"><Dot tone="bad" />Missed</span>;
  return <span className="shrink-0 text-footnote text-dim">by {shortDate(goal.deadline)}</span>;
}

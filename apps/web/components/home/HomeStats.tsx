import type { Goal, Metric, Stat } from "@bckstage/core/contracts";
import { ProgressBar, SourceBadge, StatTile } from "@/components/app";
import { full, shortDate } from "@/lib/format";

/** Three numbers: two side by side, the third full width (long labels and "missing" notes fit). */
export function StatsGrid({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((s, i) => (
        <StatTile key={s.key} label={s.label} metric={s.metric} missing={s.missingMessage} className={i === 2 ? "col-span-2" : undefined} />
      ))}
    </div>
  );
}

export function GoalCard({ goal }: { goal: Goal }) {
  const current = goal.current;
  const pct = current && goal.target > 0 ? Math.min(100, (current.value / goal.target) * 100) : null;
  return (
    <section aria-label="Obiectiv" className="flex flex-col gap-2.5 rounded-card bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="min-w-0 text-subhead font-semibold text-pretty">{goal.title}</h2>
        <GoalDeadline goal={goal} />
      </div>
      {pct !== null && current ? (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-large-title font-bold leading-[1.05] tracking-title tabular-nums">{Math.floor(pct)}%</span>
            <span className="text-footnote text-dim tabular-nums">
              {full(current.value)} din {full(goal.target)}
            </span>
          </div>
          <ProgressBar value={pct} label="Cât ai avansat spre obiectiv" />
        </>
      ) : (
        <p className="text-subhead text-muted">{missingGoalMessage(goal)}</p>
      )}
    </section>
  );
}

function GoalDeadline({ goal }: { goal: Goal }) {
  if (goal.status === "achieved") return <span className="shrink-0 text-footnote font-semibold text-ok">Atins</span>;
  if (goal.status === "missed") return <span className="shrink-0 text-footnote text-bad">Ratat pe {shortDate(goal.deadline)}</span>;
  return <span className="shrink-0 text-footnote text-dim">până pe {shortDate(goal.deadline)}</span>;
}

const METRIC_WORD: Record<string, string> = {
  streams: "stream-urile",
  monthly_listeners: "ascultătorii lunari",
  followers: "urmăritorii",
  views: "vizualizările",
  views_7d: "vizualizările din ultima săptămână",
  saves: "salvările",
};
const PLATFORM_WORD: Record<string, string> = { spotify: "Spotify", tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", facebook: "Facebook" };

/** goal.current is null: say exactly which number is missing (never estimate). */
function missingGoalMessage(goal: Goal): string {
  const [platform, metric = platform] = goal.metric.split(":");
  const what = METRIC_WORD[metric] ?? metric.replaceAll("_", " ");
  const where = PLATFORM_WORD[platform];
  const subject = goal.subject ? `pentru ${goal.subject}` : where ? `de pe ${where}` : "";
  return `Încă nu avem ${what} ${subject}, deci nu putem arăta progresul.`.replace(/\s+/g, " ");
}

/** One source line for every number on the screen, deduplicated. */
export function StatsSource({ stats, goal }: { stats: Stat[]; goal: Goal | null }) {
  const metrics = [...stats.map((s) => s.metric), goal?.current ?? null].filter((m): m is Metric => m !== null);
  const seen = new Set<string>();
  const unique = metrics.filter((m) => {
    const k = `${m.source}|${m.capturedAt.slice(0, 10)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (unique.length === 0) return null;
  return (
    <div className="-mt-1 flex flex-col gap-0.5 px-1">
      {unique.map((m) => (
        <SourceBadge key={`${m.source}${m.capturedAt}`} source={m.source} capturedAt={m.capturedAt} />
      ))}
    </div>
  );
}

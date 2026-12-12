import type { PlannedPost } from "@bckstage/core/contracts";
import { formatLabel, plural } from "./labels";

/** Ideas the critic threw out before the artist saw them, each with its reason. Quiet on purpose. */
export function CutIdeas({ posts }: { posts: PlannedPost[] }) {
  if (!posts.length) return null;
  return (
    <section aria-labelledby="cut-ideas" className="flex flex-col gap-2 pt-2">
      <div className="flex flex-col gap-1 px-1">
        <h2 id="cut-ideas" className="text-body font-semibold">
          Ideas your manager cut
        </h2>
        <p className="text-footnote text-dim">
          {plural(posts.length, "idea")} didn&apos;t fit how you work, so they never made the plan.
        </p>
      </div>
      <ul className="overflow-hidden rounded-card border border-card [&>*+*]:border-t [&>*+*]:border-card">
        {posts.map((p) => (
          <li key={p.id} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-subhead text-muted text-pretty">{p.title}</span>
              <span className="shrink-0 text-caption text-dim">{formatLabel(p.format)}</span>
            </div>
            <p className="text-footnote text-dim text-pretty">{p.criticReason ?? "Didn't match your rider."}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { Analytics } from "@bckstage/core/contracts";
import { ArrowUpRight } from "lucide-react";
import { SourceBadge } from "@/components/app";
import { compact, PLATFORM_LABEL, relativeDay } from "@/lib/format";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { sharedSource } from "./sharedSource";

type Item = Analytics["whatWorked"][number];

const times = (m: number) => `${m.toFixed(1).replace(".", ",")}×`;

/** The posts that beat the artist's usual views, each as two bars: this post vs. a usual post. */
export function WhatWorkedList({ items }: { items: Item[] }) {
  const shared = sharedSource(items.map((i) => i.post));
  const top = topFormat(items);
  return (
    <div className="flex flex-col gap-3">
      {top ? (
        <p className="px-1 text-subhead text-muted">
          Cel mai bine îți merg: <span className="font-semibold text-fg">{top}</span>
        </p>
      ) : null}
      <ol className="flex flex-col gap-3">
        {items.map((item) => (
          <WhatWorkedCard key={item.post.id} item={item} showSource={!shared} />
        ))}
      </ol>
      {shared ? <div className="px-1"><SourceBadge {...shared} /></div> : null}
    </div>
  );
}

function WhatWorkedCard({ item, showSource }: { item: Item; showSource: boolean }) {
  const { post, multiple, why, formatLabel } = item;
  const platform = PLATFORM_LABEL[post.platform] ?? post.platform;
  const usual = post.views !== null && multiple > 0 ? post.views / multiple : null;

  return (
    <li className="flex flex-col gap-4 rounded-card bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="line-clamp-2 text-subhead font-semibold text-pretty">{post.caption ? `„${post.caption}”` : (formatLabel ?? why)}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-footnote text-dim">
            <PlatformIcon platform={post.platform} className="size-3.5" />
            <span>{platform}, {relativeDay(post.postedAt).toLowerCase()}</span>
            {formatLabel && post.caption ? <span>· {formatLabel}</span> : null}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-ok/15 px-2.5 py-1 text-subhead font-bold text-ok tabular-nums" aria-label={`de ${times(multiple)} ori mai mult decât de obicei`}>
          {times(multiple)}
        </span>
      </div>

      {usual !== null && post.views !== null ? (
        <div className="flex flex-col gap-2.5" role="img" aria-label={`${compact(post.views)} vizualizări, față de aproximativ ${compact(usual)} de obicei`}>
          <Bar label="Postarea asta" value={`${compact(post.views)} vizualizări`} width={100} strong />
          <Bar label="De obicei" value={`~${compact(usual)}`} width={Math.max(6, 100 / multiple)} />
        </div>
      ) : (
        <p className="text-footnote text-dim">Nu avem vizualizările acestei postări.</p>
      )}

      {post.url || showSource ? (
        <div className="flex items-center justify-between gap-3">
          {showSource ? <SourceBadge source={post.source} capturedAt={post.capturedAt} /> : <span />}
          {post.url ? (
            <a href={post.url} target="_blank" rel="noreferrer" className="-my-3 inline-flex min-h-11 shrink-0 items-center gap-0.5 text-footnote font-semibold text-fg">
              Vezi pe {platform}<ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function Bar({ label, value, width, strong = false }: { label: string; value: string; width: number; strong?: boolean }) {
  return (
    <div className="flex flex-col gap-1" aria-hidden="true">
      <div className="flex justify-between text-caption">
        <span className={strong ? "text-fg" : "text-dim"}>{label}</span>
        <span className={strong ? "font-semibold text-fg tabular-nums" : "text-dim tabular-nums"}>{value}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-raised">
        <div className={strong ? "h-full rounded-full bg-fg" : "h-full rounded-full bg-line"} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

/** The format that appears most among the top posts, if it leads (2 of 3, or all of them). */
function topFormat(items: Item[]): string | null {
  const counts = new Map<string, number>();
  for (const i of items) if (i.formatLabel && i.formatLabel !== "Postare") counts.set(i.formatLabel, (counts.get(i.formatLabel) ?? 0) + 1);
  const [best] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!best) return null;
  return best[1] >= Math.max(2, Math.ceil(items.length / 2)) ? best[0].toLowerCase() : null;
}

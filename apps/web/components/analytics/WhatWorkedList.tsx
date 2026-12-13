import type { Analytics } from "@bckstage/core/contracts";
import { ArrowUpRight } from "lucide-react";
import { SourceBadge } from "@/components/app";
import { compact, PLATFORM_LABEL, relativeDay, shortSourceLine } from "@/lib/format";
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

/** "⏰⏰ #5minute #fyp" → "": hashtags and emoji are noise in a title. */
function cleanCaption(caption: string | null | undefined): string {
  return (caption ?? "")
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function WhatWorkedCard({ item, showSource }: { item: Item; showSource: boolean }) {
  const { post, multiple, why, formatLabel } = item;
  const platform = PLATFORM_LABEL[post.platform] ?? post.platform;
  const usual = post.views !== null && multiple > 0 ? post.views / multiple : null;
  const caption = cleanCaption(post.caption);
  const title = caption ? `„${caption}”` : (formatLabel ?? why);

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-subhead font-semibold">{title}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-footnote text-dim">
            <PlatformIcon platform={post.platform} className="size-3.5" />
            <span>{platform}, {relativeDay(post.postedAt).toLowerCase()}</span>
            {formatLabel && caption ? <span>· {formatLabel}</span> : null}
          </span>
        </div>
        <span className="flex shrink-0 items-center gap-1">
          <span className="rounded-full bg-ok/15 px-2.5 py-1 text-subhead font-bold text-ok tabular-nums" aria-label={`de ${times(multiple)} ori mai mult decât de obicei`}>
            {times(multiple)}
          </span>
          {post.url ? <ArrowUpRight className="size-4 text-dim" aria-hidden="true" /> : null}
        </span>
      </div>
      {usual !== null && post.views !== null ? (
        <div className="flex flex-col gap-1.5" role="img" aria-label={`${compact(post.views)} vizualizări, față de aproximativ ${compact(usual)} de obicei`}>
          <div className="flex justify-between text-caption tabular-nums" aria-hidden="true">
            <span className="font-semibold text-fg">{compact(post.views)} vizualizări</span>
            <span className="text-dim">de obicei ~{compact(usual)}</span>
          </div>
          <div className="flex flex-col gap-1" aria-hidden="true">
            <div className="h-1.5 rounded-full bg-fg" />
            <div className="h-1.5 rounded-full bg-line" style={{ width: `${Math.max(2, 100 / multiple)}%` }} />
          </div>
        </div>
      ) : null}
      {showSource ? <p className="text-caption text-dim">{shortSourceLine(post)}</p> : null}
    </>
  );
  const cls = "flex flex-col gap-3 rounded-card bg-card p-4";
  return (
    <li>
      {post.url ? (
        <a href={post.url} target="_blank" rel="noreferrer" aria-label={`${title}, vezi pe ${platform}`} className={`${cls} transition-transform active:scale-[0.98]`}>
          {body}
        </a>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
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

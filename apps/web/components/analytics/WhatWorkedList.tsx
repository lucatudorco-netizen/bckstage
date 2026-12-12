import type { Analytics } from "@bckstage/core/contracts";
import { ArrowUpRight } from "lucide-react";
import { SourceBadge } from "@/components/app";
import { compact, PLATFORM_LABEL, relativeDay } from "@/lib/format";
import { sharedSource } from "./sharedSource";

type Item = Analytics["whatWorked"][number];

/** Top posts, each with its multiple of the artist's median and why it worked. */
export function WhatWorkedList({ items }: { items: Item[] }) {
  const shared = sharedSource(items.map((i) => i.post));
  return (
    <div className="flex flex-col gap-2">
      <ol className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
        {items.map((item) => (
          <WhatWorkedRow key={item.post.id} item={item} showSource={!shared} />
        ))}
      </ol>
      {shared ? <div className="px-4"><SourceBadge {...shared} /></div> : null}
    </div>
  );
}

function WhatWorkedRow({ item, showSource }: { item: Item; showSource: boolean }) {
  const { post, multiple, why } = item;
  const platform = PLATFORM_LABEL[post.platform] ?? post.platform;
  return (
    <li className="flex gap-4 p-4">
      <span className="w-14 shrink-0 text-title2 font-bold leading-tight tracking-title tabular-nums" aria-label={`de ${multiple.toFixed(1).replace(".", ",")} ori mai mult decât de obicei`}>
        {multiple.toFixed(1).replace(".", ",")}×
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-subhead font-semibold text-pretty">{why}</p>
        <p className="line-clamp-2 text-footnote text-muted">{post.caption}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-footnote text-dim tabular-nums">
          <span>{platform}, {relativeDay(post.postedAt)}</span>
          {post.views !== null ? <span>{compact(post.views)} vizualizări</span> : <span>Vizualizări necunoscute</span>}
          {post.url ? (
            <a href={post.url} target="_blank" rel="noreferrer" className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-fg">
              Deschide<ArrowUpRight className="size-3.5" aria-hidden="true" />
              <span className="sr-only"> pe {platform}</span>
            </a>
          ) : null}
        </div>
        {showSource ? <SourceBadge source={post.source} capturedAt={post.capturedAt} /> : null}
      </div>
    </li>
  );
}

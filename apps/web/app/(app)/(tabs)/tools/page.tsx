"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Scissors, Sparkles } from "lucide-react";
import type { Media } from "@bckstage/core/contracts";
import { ChipRow, Chip, EmptyState, ErrorState, LargeTitle, Screen, Skeleton } from "@/components/app";
import { MediaTile } from "@/components/tools/MediaTile";
import { VideoPickerSheet } from "@/components/tools/VideoPickerSheet";
import { isVideo } from "@/components/tools/lib";
import { useMedia } from "@/lib/queries";

export default function ToolsPage() {
  const [picking, setPicking] = useState(false);

  return (
    <Screen tabs>
      <LargeTitle title="Unelte" />

      <div className="grid gap-3 sm:grid-cols-2">
        <ToolCard href="/tools/refresh" icon={Sparkles} title="Reîmprospătează" tag="AI" />
        <ToolCard onClick={() => setPicking(true)} icon={Scissors} title="Editează" tag="Manual" />
      </div>

      <Library onUpload={() => setPicking(true)} />

      <VideoPickerSheet open={picking} onClose={() => setPicking(false)} />
    </Screen>
  );
}

type ToolCardProps = { icon: typeof Scissors; title: string; tag: string; href?: string; onClick?: () => void };

/** One of the two big entries: icon and tag on top, the name at the bottom. */
function ToolCard({ icon: Icon, title, tag, href, onClick }: ToolCardProps) {
  const inner = (
    <>
      <span className="flex items-start justify-between">
        <span className="flex size-11 items-center justify-center rounded-inner shadow-[inset_0_0_0_1px_rgb(242_239_233/0.1)]">
          <Icon className="size-[20px]" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-dim transition-[transform,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-title3 font-semibold tracking-sub">{title}</span>
        <span className="text-caption text-dim">{tag}</span>
      </span>
    </>
  );
  const cls = "group flex min-h-[128px] w-full flex-col justify-between rounded-card bg-card p-4 text-left transition-[transform,background-color] duration-300 ease-[var(--ease-out)] hover:bg-fg/[0.03] active:scale-[0.985] lg:aspect-[16/7] lg:p-6";
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

type Filter = "all" | "videos" | "archive";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Toate" },
  { value: "videos", label: "Clipuri" },
  { value: "archive", label: "Video-uri" },
];

const matches = (m: Media, f: Filter) =>
  f === "all" ? true : f === "archive" ? m.kind === "archive" : isVideo(m) && m.kind !== "archive";

function Library({ onUpload }: { onUpload: () => void }) {
  const media = useMedia();
  const [filter, setFilter] = useState<Filter>("all");
  const all = (media.data ?? []).filter(isVideo).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shown = all.filter((m) => matches(m, filter));
  const present = FILTERS.filter((f) => f.value === "all" || all.some((m) => matches(m, f.value)));

  return (
    <section aria-labelledby="library" className="flex flex-col gap-3 pt-4">
      <div className="flex items-baseline justify-between">
        <h2 id="library" className="text-title3 font-semibold tracking-sub">Biblioteca ta</h2>
        {all.length ? <span className="text-footnote text-dim tabular-nums">{all.length} {all.length === 1 ? "fișier" : all.length % 100 > 0 && all.length % 100 < 20 ? "fișiere" : "de fișiere"}</span> : null}
      </div>

      {present.length > 2 ? (
        <ChipRow>
          {present.map((f) => (
            <Chip key={f.value} selected={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
            </Chip>
          ))}
        </ChipRow>
      ) : null}

      {media.isPending ? (
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-6 lg:gap-3" aria-busy="true" aria-label="Se încarcă biblioteca">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-inner" />)}
        </div>
      ) : media.error ? (
        <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          className="py-6"
          title="Nimic aici încă"
          action={
            <button type="button" onClick={onUpload} className="h-11 rounded-full px-5 text-subhead font-medium active:scale-[0.97] shadow-[inset_0_0_0_1px_rgb(242_239_233/0.16)] transition-[background-color,box-shadow,transform] duration-300 hover:bg-fg/[0.04] hover:shadow-[inset_0_0_0_1px_rgb(242_239_233/0.28)]">
              Încarcă un video
            </button>
          }
        />
      ) : (
        <ul className="grid grid-cols-3 gap-2 lg:grid-cols-6 lg:gap-3">
          {shown.map((m) => (
            <li key={m.id}>
              <MediaTile media={m} href={`/tools/editor/${m.id}`} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

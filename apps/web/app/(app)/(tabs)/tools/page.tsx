"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Clapperboard, Image as ImageIcon, Scissors } from "lucide-react";
import type { Media } from "@bckstage/core/contracts";
import { ChipRow, Chip, EmptyState, ErrorState, LargeTitle, Screen, Skeleton } from "@/components/app";
import { CoverSheet } from "@/components/tools/CoverSheet";
import { MediaTile } from "@/components/tools/MediaTile";
import { VideoPickerSheet } from "@/components/tools/VideoPickerSheet";
import { isVideo } from "@/components/tools/lib";
import { useMedia } from "@/lib/queries";

/** Tools tab: only the tools that are fully built, then the media library. */
export default function ToolsPage() {
  const [picking, setPicking] = useState(false);
  const [cover, setCover] = useState<Media | null>(null);
  const covers = useMedia("cover").data?.length ?? 0;

  return (
    <Screen tabs>
      <LargeTitle title="Unelte" />

      <div className="flex flex-col gap-2">
        <ToolCard
          href="/tools/cover"
          icon={ImageIcon}
          title="Copertă"
          body={covers ? `Fă o copertă cu AI. Ai ${covers} în bibliotecă.` : "Fă o copertă pentru lansare cu AI."}
        />
        <ToolCard onClick={() => setPicking(true)} icon={Scissors} title="Editează un clip" body="Taie, încadrează 9:16, pune text." />
        <ToolCard href="/tools/refresh" icon={Clapperboard} title="Clipuri din video-urile tale" body="Clipuri noi din video-urile vechi." />
      </div>

      <Library onCover={setCover} onUpload={() => setPicking(true)} />

      <VideoPickerSheet open={picking} onClose={() => setPicking(false)} />
      <CoverSheet cover={cover} onClose={() => setCover(null)} />
    </Screen>
  );
}

type ToolCardProps = { icon: typeof Scissors; title: string; body: string; href?: string; onClick?: () => void };

function ToolCard({ icon: Icon, title, body, href, onClick }: ToolCardProps) {
  const inner = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-inner bg-raised">
        <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="text-body font-semibold tracking-sub">{title}</span>
        <span className="text-subhead text-muted">{body}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-dim" strokeWidth={2.4} aria-hidden="true" />
    </>
  );
  const cls = "flex w-full items-center gap-3.5 rounded-card bg-card p-4 transition-transform active:scale-[0.98]";
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

type Filter = "all" | "videos" | "archive" | "covers";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Toate" },
  { value: "videos", label: "Clipuri" },
  { value: "archive", label: "Video-uri" },
  { value: "covers", label: "Coperți" },
];

const matches = (m: Media, f: Filter) =>
  f === "all" ? true : f === "covers" ? m.kind === "cover" : f === "archive" ? m.kind === "archive" : isVideo(m) && m.kind !== "archive";

function Library({ onCover, onUpload }: { onCover: (m: Media) => void; onUpload: () => void }) {
  const media = useMedia();
  const [filter, setFilter] = useState<Filter>("all");
  const all = [...(media.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
        <div className="grid grid-cols-3 gap-2" aria-busy="true" aria-label="Se încarcă biblioteca">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-inner" />)}
        </div>
      ) : media.error ? (
        <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />
      ) : all.length === 0 ? (
        <EmptyState
          className="py-6"
          title="Nimic aici încă"
          body="Aici apar video-urile, clipurile și coperțile tale."
          action={
            <button type="button" onClick={onUpload} className="h-11 rounded-full bg-raised px-5 text-subhead font-semibold active:scale-[0.97]">
              Încarcă un video
            </button>
          }
        />
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {shown.map((m) => (
            <li key={m.id}>
              {isVideo(m) ? <MediaTile media={m} href={`/tools/editor/${m.id}`} /> : <MediaTile media={m} onClick={() => onCover(m)} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

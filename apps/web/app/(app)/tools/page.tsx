"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Clapperboard, Image as ImageIcon, Scissors, Smartphone } from "lucide-react";
import type { Media } from "@bckstage/core/contracts";
import { EmptyState, ErrorState, LargeTitle, NavBar, Screen, Skeleton } from "@/components/app";
import { CoverSheet } from "@/components/tools/CoverSheet";
import { MediaTile } from "@/components/tools/MediaTile";
import { VideoPickerSheet } from "@/components/tools/VideoPickerSheet";
import { isVideo } from "@/components/tools/lib";
import { useMedia } from "@/lib/queries";

export default function ToolsPage() {
  const [picking, setPicking] = useState(false);
  const [cover, setCover] = useState<Media | null>(null);

  return (
    <Screen>
      <NavBar back="/create" />
      <LargeTitle title="Tools" className="pt-0" />

      <div className="flex flex-col gap-2">
        <ToolCard href="/tools/refresh" icon={Clapperboard} title="Content refresh" body="New clips from videos you already have" />
        <ToolCard href="/tools/shorts" icon={Smartphone} title="Shorts from a music video" body="Upload a music video, get 3 to 5 vertical clips" />
        <ToolCard onClick={() => setPicking(true)} icon={Scissors} title="Video editor" body="Trim, crop to 9:16 and add text" />
        <ToolCard href="/tools/cover" icon={ImageIcon} title="Album cover" body="4 cover ideas from your style and release" />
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

function Library({ onCover, onUpload }: { onCover: (m: Media) => void; onUpload: () => void }) {
  const media = useMedia();

  return (
    <section aria-labelledby="library" className="flex flex-col gap-3 pt-4">
      <div className="flex items-baseline justify-between">
        <h2 id="library" className="text-title3 font-semibold tracking-sub">Your library</h2>
        {media.data?.length ? <span className="text-footnote text-dim tabular-nums">{media.data.length} {media.data.length === 1 ? "file" : "files"}</span> : null}
      </div>

      {media.isPending ? (
        <div className="grid grid-cols-3 gap-2" aria-busy="true" aria-label="Loading your library">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-inner" />)}
        </div>
      ) : media.error ? (
        <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />
      ) : media.data.length === 0 ? (
        <EmptyState
          className="py-6"
          title="Nothing here yet"
          body="Videos you upload, clips you cut and covers you make all land here."
          action={
            <button type="button" onClick={onUpload} className="h-11 rounded-full bg-raised px-5 text-subhead font-semibold active:scale-[0.97]">
              Upload a video
            </button>
          }
        />
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {media.data.map((m) => (
            <li key={m.id}>
              {isVideo(m) ? <MediaTile media={m} href={`/tools/editor/${m.id}`} /> : <MediaTile media={m} onClick={() => onCover(m)} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

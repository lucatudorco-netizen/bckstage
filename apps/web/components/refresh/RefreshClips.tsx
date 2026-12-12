"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download } from "lucide-react";
import type { ArchiveItem, Media, PlannedPost } from "@bckstage/core/contracts";
import { Button, EmptyState, buttonClass, useToast } from "@/components/app";
import { api } from "@/lib/api-client";
import { useArchive, useAttachMedia, useHome, useMedia, usePlannedPost } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** Posts that can still take a video. */
const OPEN = new Set<PlannedPost["status"]>(["approved", "media_ready", "missed"]);

/** The post a new clip goes to: the one we came from (?post=), else today's post if it still needs a video. */
export function useTargetPost(postId: string | null) {
  const home = useHome();
  const fromUrl = usePlannedPost(postId ?? "");
  const post = postId ? fromUrl.data : home.data?.today;
  if (!post || !OPEN.has(post.status)) return null;
  return { post, label: postId ? "Use in this post" : "Use in today's post" };
}

/** Finished refresh clips: playable inline, with what they were cut from and what to do next. */
export function RefreshClips({ ids, postId }: { ids: string[]; postId: string | null }) {
  const media = useMedia("refresh");
  const archive = useArchive();
  const target = useTargetPost(postId);

  if (!ids.length) {
    return <EmptyState pose="off" title="No clips this time" body="Your archive didn't have strong enough moments. Add a live clip with a clear chorus and try again." />;
  }
  const titles = new Map((archive.data?.items ?? []).map((i: ArchiveItem) => [i.id, i.title]));
  return (
    <section aria-labelledby="clips" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="clips" className="text-title3 font-semibold tracking-sub">
          {ids.length === 1 ? "1 new clip" : `${ids.length} new clips`}
        </h2>
        <p className="text-subhead text-muted">They&apos;re in your library too.</p>
      </div>
      <ul className="flex flex-col gap-3">
        {ids.map((id, i) => (
          <ClipCard key={id} id={id} index={i} media={media.data?.find((m) => m.id === id)} titles={titles} target={target} />
        ))}
      </ul>
    </section>
  );
}

type ClipProps = { id: string; index: number; media: Media | undefined; titles: Map<string, string>; target: ReturnType<typeof useTargetPost> };

function ClipCard({ id, index, media, titles, target }: ClipProps) {
  const router = useRouter();
  const toast = useToast();
  const attach = useAttachMedia();
  const src = api.mediaUrl(id);
  const sources = (media?.sourceItems ?? []).flatMap((sourceId) => {
    const title = titles.get(sourceId);
    return title ? [{ id: sourceId, title }] : [];
  });
  const attached = Boolean(target && target.post.media.some((m) => m.id === id));

  const use = () => {
    if (!target) return;
    attach.mutate(
      { postId: target.post.id, mediaId: id },
      {
        onSuccess: (post) => toast({ text: "Added to your post.", action: { label: "Open", onClick: () => router.push(`/post/${post.id}`) } }),
        onError: (e) => toast({ text: e.message }),
      },
    );
  };

  return (
    <li className="flex flex-col gap-3 rounded-card bg-card p-3">
      <div className="flex gap-3">
        <video src={src} playsInline controls preload="metadata" aria-label={`Clip ${index + 1}`} className="aspect-[9/16] w-32 shrink-0 rounded-inner bg-raised object-cover" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
          <p className="text-subhead font-semibold text-pretty">{media?.description ?? `Clip ${index + 1}`}</p>
          {sources.length ? (
            <div className="flex flex-col gap-1">
              <p className="text-caption font-semibold text-dim">Cut from</p>
              <ul className="flex flex-col gap-0.5">
                {sources.map((source) => (
                  <li key={source.id} className="line-clamp-2 text-footnote text-muted">{source.title}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {media?.durationSec ? <p className="text-footnote text-dim tabular-nums">{Math.round(media.durationSec)}s · 9:16</p> : null}
        </div>
      </div>
      <div className="flex gap-2">
        {target ? (
          <Button size="md" variant="secondary" className="flex-1" onClick={use} disabled={attach.isPending || attached}>
            {attached ? (
              <>
                <Check className="size-4" strokeWidth={2.6} aria-hidden="true" />
                In your post
              </>
            ) : attach.isPending ? (
              "Adding…"
            ) : (
              target.label
            )}
          </Button>
        ) : null}
        <Link href={`/tools/editor/${id}`} className={buttonClass("secondary", "md", cn(!target && "flex-1"))}>
          Edit
        </Link>
        <a href={src} download aria-label={`Download clip ${index + 1}`} className={buttonClass("secondary", "md", "w-11 shrink-0 px-0")}>
          <Download className="size-5" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </li>
  );
}

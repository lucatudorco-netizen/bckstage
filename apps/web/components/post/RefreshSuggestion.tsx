"use client";

import Link from "next/link";
import type { PlannedPost } from "@bckstage/core/contracts";
import { Button, useToast } from "@/components/app";
import { api } from "@/lib/api-client";
import { useAttachMedia, useMedia } from "@/lib/queries";

/**
 * "No time to film?": a Content refresh clip proposed for this post. Quiet on purpose:
 * the artist's own footage stays the main path (the bottom button), this is the fallback.
 */
export function RefreshSuggestion({ post }: { post: PlannedPost }) {
  const mediaId = post.suggestedRefreshMediaId;
  const toast = useToast();
  const attach = useAttachMedia();
  const media = useMedia("refresh");
  if (!mediaId) return null;
  const clip = media.data?.find((m) => m.id === mediaId);

  const use = () =>
    attach.mutate(
      { postId: post.id, mediaId },
      { onSuccess: () => toast({ text: "Clip added. Write the caption, then publish." }), onError: (e) => toast({ text: e.message }) },
    );

  return (
    <section aria-label="A clip from your archive" className="flex gap-3 rounded-card bg-card p-3">
      <video
        src={`${api.mediaUrl(mediaId)}#t=0.1`}
        playsInline
        controls
        preload="metadata"
        aria-label="Suggested clip"
        className="aspect-[9/16] w-24 shrink-0 rounded-inner bg-raised object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
        <p className="text-subhead font-semibold text-pretty">No time to film? I cut a clip from your archive.</p>
        {clip?.description ? <p className="line-clamp-3 text-footnote text-muted">{clip.description}</p> : null}
        <div className="mt-auto flex items-center gap-2 pt-1">
          <Button size="sm" variant="secondary" onClick={use} disabled={attach.isPending}>
            {attach.isPending ? "Adding…" : "Use it"}
          </Button>
          <Link href={`/tools/refresh?post=${post.id}`} className="flex h-11 items-center px-2 text-footnote text-muted">
            More options
          </Link>
        </div>
      </div>
    </section>
  );
}

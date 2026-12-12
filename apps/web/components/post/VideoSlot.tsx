"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Film, Plus, SlidersHorizontal } from "lucide-react";
import type { Media, PlannedPost } from "@bckstage/core/contracts";
import { useToast } from "@/components/app/Toast";
import { api } from "@/lib/api-client";
import { usePatchPlannedPost, useUpload } from "@/lib/queries";
import { buttonClass } from "@/components/app/Button";
import { Section, Spinner } from "./Section";

/** The newest file attached to the post: an edited version wins over the raw upload it came from. */
export function currentMedia(post: PlannedPost): Media | null {
  return post.media
    .filter((m) => m.kind !== "cover").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
}

/** Id of the hidden file input, so the screen's bottom button can open the same picker. */
export const VIDEO_INPUT_ID = "post-video-input";

/** Upload the day's video (camera roll on iPhone), preview it, send it to the editor. */
export function VideoSlot({ post, locked }: { post: PlannedPost; locked: boolean }) {
  const toast = useToast();
  const upload = useUpload(post.id);
  const patch = usePatchPlannedPost(post.id);
  const input = useRef<HTMLInputElement>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const media = currentMedia(post);

  const send = (file: File) => {
    setLastFile(file);
    upload.mutate(file, {
      onSuccess: (m) => {
        // A replacement should be the only video on the post.
        if (media) patch.mutate({ mediaIds: [m.id] });
        toast({ text: media ? "Video replaced." : "Video added." });
      },
    });
  };

  const picker = (
    <input
      ref={input}
      id={VIDEO_INPUT_ID}
      type="file"
      accept="video/*"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) send(file);
      }}
    />
  );

  if (upload.isPending) {
    return (
      <Section title="Video">
        <div role="status" className="flex min-h-[120px] flex-col items-center justify-center gap-3 rounded-card bg-card px-6 text-center">
          <Spinner className="size-6" />
          <p className="text-subhead text-muted">
            Uploading <span className="text-fg">{lastFile?.name ?? "your video"}</span>
          </p>
          <p className="text-footnote text-dim">Keep this screen open until it finishes.</p>
        </div>
        {picker}
      </Section>
    );
  }

  const error = upload.isError ? (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-inner bg-card px-4 py-3">
      <p className="text-subhead text-bad">{upload.error.message}</p>
      {lastFile ? (
        <button type="button" onClick={() => send(lastFile)} className="h-9 shrink-0 rounded-full bg-raised px-4 text-subhead font-semibold">
          Retry
        </button>
      ) : null}
    </div>
  ) : null;

  if (!media) {
    if (locked) return null;
    return (
      <Section title="Video">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex min-h-[148px] flex-col items-center justify-center gap-3 rounded-card bg-card px-6 text-center transition-transform active:scale-[0.98]"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-fg">
            <Plus className="size-6 text-bg" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-body font-semibold">Add your video</span>
            <span className="text-footnote text-dim">From your camera roll or files</span>
          </span>
        </button>
        {post.suggestedRefreshMediaId ? null : (
          <Link href={`/tools/refresh?post=${post.id}`} className="flex min-h-11 items-center justify-center text-footnote text-muted active:opacity-60">
            No time to film? Cut a clip from your archive
          </Link>
        )}
        {picker}
        {error}
      </Section>
    );
  }

  return (
    <Section
      title="Video"
      trailing={
        locked ? null : (
          <button type="button" onClick={() => input.current?.click()} className="-my-2 h-11 px-1 text-subhead text-muted active:opacity-60">
            Replace
          </button>
        )
      }
    >
      <div className="flex flex-col items-center gap-3 rounded-card bg-card p-3">
        <video
          key={media.id}
          src={api.mediaUrl(media.id)}
          controls
          playsInline
          preload="metadata"
          className="aspect-[9/16] max-h-[420px] w-auto max-w-full rounded-inner bg-raised object-contain"
        >
          <track kind="captions" />
        </video>
        <div className="flex w-full items-center justify-between gap-3 px-1">
          <span className="flex min-w-0 items-center gap-1.5 text-footnote text-dim tabular-nums">
            <Film className="size-3.5 shrink-0" aria-hidden="true" />
            {media.kind === "edited" ? "Edited version" : media.kind === "short" ? "Short" : media.kind === "refresh" ? "From your archive" : "Your upload"}
            {media.durationSec ? ` · ${Math.round(media.durationSec)}s` : ""}
          </span>
          {locked ? null : (
            <Link
              href={`/tools/editor/${media.id}?post=${post.id}&return=${encodeURIComponent(`/post/${post.id}`)}`}
              className={buttonClass("secondary", "sm", "shrink-0")}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Edit in Tools
            </Link>
          )}
        </div>
      </div>
      {picker}
      {error}
    </Section>
  );
}

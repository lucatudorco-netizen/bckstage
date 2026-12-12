"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Film, Image as ImageIcon, Plus, SlidersHorizontal } from "lucide-react";
import type { Media, PlannedPost } from "@bckstage/core/contracts";
import { useToast } from "@/components/app/Toast";
import { api } from "@/lib/api-client";
import { useAttachMedia, useMedia, usePatchPlannedPost, useUpload } from "@/lib/queries";
import { Button, buttonClass } from "@/components/app/Button";
import { Sheet } from "@/components/app/Sheet";
import { isImagePost } from "./mediaType";
import { Section, Spinner } from "./Section";

/** The newest file attached to the post: an edited version wins over the raw upload it came from. Image posts can carry a cover. */
export function currentMedia(post: PlannedPost): Media | null {
  const image = isImagePost(post);
  return post.media
    .filter((m) => image || m.kind !== "cover").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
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
  const image = isImagePost(post);
  const noun = image ? "imaginea" : "video-ul";
  const Noun = image ? "Imagine" : "Video";
  const [pickCover, setPickCover] = useState(false);

  const send = (file: File) => {
    setLastFile(file);
    upload.mutate(file, {
      onSuccess: (m) => {
        // A replacement should be the only video on the post.
        if (media) patch.mutate({ mediaIds: [m.id] });
        toast({ text: image ? (media ? "Imagine înlocuită." : "Imagine adăugată.") : media ? "Video înlocuit." : "Video adăugat." });
      },
    });
  };

  const picker = (
    <input
      ref={input}
      id={VIDEO_INPUT_ID}
      type="file"
      accept={image ? "image/*" : "video/*"}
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
      <Section title={Noun}>
        <div role="status" className="flex min-h-[120px] flex-col items-center justify-center gap-3 rounded-card bg-card px-6 text-center">
          <Spinner className="size-6" />
          <p className="text-subhead text-muted">
            Se încarcă <span className="text-fg">{lastFile?.name ?? noun}</span>
          </p>
          <p className="text-footnote text-dim">Nu închide ecranul până termină.</p>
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
          Reîncearcă
        </button>
      ) : null}
    </div>
  ) : null;

  if (!media) {
    if (locked) return null;
    return (
      <Section title={Noun}>
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex min-h-[148px] flex-col items-center justify-center gap-3 rounded-card bg-card px-6 text-center transition-transform active:scale-[0.98]"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-fg">
            <Plus className="size-6 text-bg" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-body font-semibold">{image ? "Încarcă imaginea" : "Încarcă video"}</span>
            <span className="text-footnote text-dim">Din galerie sau fișiere</span>
          </span>
        </button>
        {image ? (
          <>
            <button type="button" onClick={() => setPickCover(true)} className="flex min-h-11 items-center justify-center text-footnote text-muted active:opacity-60">
              Folosește o copertă făcută de tine
            </button>
            <CoverPicker open={pickCover} onClose={() => setPickCover(false)} postId={post.id} />
          </>
        ) : post.suggestedRefreshMediaId ? null : (
          <Link href={`/tools/refresh?post=${post.id}`} className="flex min-h-11 items-center justify-center text-footnote text-muted active:opacity-60">
            N-ai timp să filmezi? Taie un clip din arhivă
          </Link>
        )}
        {picker}
        {error}
      </Section>
    );
  }

  return (
    <Section
      title={Noun}
      trailing={
        locked ? null : (
          <button type="button" onClick={() => input.current?.click()} className="-my-2 h-11 px-1 text-subhead text-muted active:opacity-60">
            Înlocuiește
          </button>
        )
      }
    >
      <div className="flex flex-col items-center gap-3 rounded-card bg-card p-3">
        {media.mime.startsWith("image/") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={media.id} src={api.mediaUrl(media.id)} alt="Imaginea ta pentru postare" className="max-h-[420px] w-auto max-w-full rounded-inner bg-raised object-contain" />
        ) : (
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
        )}
        <div className="flex w-full items-center justify-between gap-3 px-1">
          <span className="flex min-w-0 items-center gap-1.5 text-footnote text-dim tabular-nums">
            {media.mime.startsWith("image/") ? <ImageIcon className="size-3.5 shrink-0" aria-hidden="true" /> : <Film className="size-3.5 shrink-0" aria-hidden="true" />}
            {media.kind === "cover" ? "Copertă AI" : media.mime.startsWith("image/") ? "Imaginea ta" : media.kind === "edited" ? "Versiune editată" : media.kind === "short" ? "Short" : media.kind === "refresh" ? "Din arhiva ta" : "Încărcat de tine"}
            {media.durationSec ? ` · ${Math.round(media.durationSec)}s` : ""}
          </span>
          {locked || media.mime.startsWith("image/") ? null : (
            <Link
              href={`/tools/editor/${media.id}?post=${post.id}&return=${encodeURIComponent(`/post/${post.id}`)}`}
              className={buttonClass("secondary", "sm", "shrink-0")}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Editează în Unelte
            </Link>
          )}
        </div>
      </div>
      {picker}
      {error}
    </Section>
  );
}

/** Covers from the library, to put on an image post in one tap. */
function CoverPicker({ open, onClose, postId }: { open: boolean; onClose: () => void; postId: string }) {
  const covers = useMedia("cover");
  const attach = useAttachMedia();
  const toast = useToast();
  const list = [...(covers.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Sheet open={open} onClose={onClose} title="Folosește o copertă făcută de tine">
      {covers.isPending ? (
        <div className="grid grid-cols-3 gap-2">{Array.from({ length: 3 }, (_, i) => <span key={i} className="aspect-square animate-pulse rounded-inner bg-card" />)}</div>
      ) : list.length === 0 ? (
        <>
          <p className="-mt-2 text-subhead text-muted">N-ai făcut încă o copertă. Fă 4 cu AI într-un minut.</p>
          <Link href="/tools/cover" className={buttonClass("primary", "lg", "mb-2")}>Fă o copertă</Link>
        </>
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2">
            {list.map((m, i) => (
              <li key={m.id}>
                <button
                  type="button"
                  disabled={attach.isPending}
                  aria-label={`Folosește coperta ${i + 1}`}
                  onClick={() =>
                    attach.mutate(
                      { postId, mediaId: m.id },
                      { onSuccess: () => { toast({ text: "Copertă adăugată." }); onClose(); }, onError: (e) => toast({ text: e.message }) },
                    )
                  }
                  className="relative block aspect-square w-full overflow-hidden rounded-inner bg-card active:scale-[0.97] disabled:opacity-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={api.mediaUrl(m.id)} alt="" loading="lazy" className="size-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded-full bg-bg/70 px-1.5 text-[10px] font-semibold leading-4">AI</span>
                </button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" onClick={onClose} className="mb-2">Anulează</Button>
        </>
      )}
    </Sheet>
  );
}

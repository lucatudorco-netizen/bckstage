"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import type { Media } from "@bckstage/core/contracts";
import { Button, ButtonLink, Chip, EmptyState, ErrorState, NavBar, Screen, Skeleton, buttonClass } from "@/components/app";
import { JobPanel } from "@/components/tools/JobPanel";
import { EditorStage, type TextOverlay } from "@/components/tools/editor/EditorStage";
import { Segmented } from "@/components/tools/editor/Segmented";
import { TextPanel } from "@/components/tools/editor/TextPanel";
import { TrimTrack } from "@/components/tools/editor/TrimTrack";
import { useVideoPlayback, type Range, type VideoMeta } from "@/components/tools/editor/useVideoPlayback";
import { clock, isVideo, resultMediaIds, safeReturn, withParams } from "@/components/tools/lib";
import { api } from "@/lib/api-client";
import { keys, useEdit, useJob, useMedia } from "@/lib/queries";

type Mode = "trim" | "crop" | "text";
const MODES: { value: Mode; label: string }[] = [
  { value: "trim", label: "Trim" },
  { value: "crop", label: "Crop" },
  { value: "text", label: "Text" },
];

/** Loads the media, then hands it to the editor. `?return=` and `?post=` come from the post screen. */
export function EditorScreen() {
  const { mediaId } = useParams<{ mediaId: string }>();
  const params = useSearchParams();
  const back = safeReturn(params.get("return")) ?? "/tools";
  const media = useMedia();
  const item = media.data?.find((m) => m.id === mediaId);

  if (media.isPending) {
    return (
      <Screen>
        <NavBar back={back} title="Edit video" />
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
          <Skeleton className="h-11 rounded-[12px]" />
          <Skeleton className="mx-auto aspect-[9/16] h-[min(44dvh,420px)]" />
          <Skeleton className="h-14 rounded-inner" />
        </div>
      </Screen>
    );
  }
  if (media.error) {
    return (
      <Screen>
        <NavBar back={back} title="Edit video" />
        <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />
      </Screen>
    );
  }
  if (!item || !isVideo(item)) {
    return (
      <Screen bottom={<ButtonLink href="/tools">Back to Tools</ButtonLink>}>
        <NavBar back={back} title="Edit video" />
        <EmptyState
          pose="off"
          title={item ? "Only videos can be edited" : "We can't find this video"}
          body={item ? "Covers and photos open in your library instead." : "It may have been removed from your library. Pick another one from Tools."}
        />
      </Screen>
    );
  }
  return <Editor item={item} back={back} />;
}

function Editor({ item, back }: { item: Media; back: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = safeReturn(params.get("return"));
  // Coming from a post: the export replaces that post's video. `?post=` wins; `?return=/post/<id>` is the fallback.
  const plannedPostId = params.get("post") ?? returnTo?.match(/^\/post\/([^/?#]+)/)?.[1] ?? undefined;
  const jobId = params.get("job");

  const [mode, setMode] = useState<Mode>("trim");
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [trim, setTrim] = useState<Range | null>(null);
  const [cropX, setCropX] = useState(0.5);
  const [text, setText] = useState<TextOverlay>({ value: "", position: "bottom", preset: "clean" });

  const duration = meta?.duration || item.durationSec || 0;
  const range = trim ?? (duration ? { start: 0, end: duration } : null);
  const player = useVideoPlayback(range, setMeta);
  const w = meta?.width || item.width;
  const h = meta?.height || item.height;
  const aspect = w && h ? w / h : null;
  const needsCrop = aspect !== null && aspect > 9 / 16 + 0.01;

  const edit = useEdit();
  const job = useJob(jobId);
  const status = job.data?.status;

  const qc = useQueryClient();
  useEffect(() => {
    if (status !== "done") return;
    // The post and the library changed on the server; don't show cached copies.
    void qc.invalidateQueries({ queryKey: ["media"] });
    if (plannedPostId) void Promise.all([qc.invalidateQueries({ queryKey: keys.plannedPost(plannedPostId) }), qc.invalidateQueries({ queryKey: keys.home })]);
    if (returnTo) router.push(returnTo);
  }, [status, returnTo, router, qc, plannedPostId]);

  const exportVideo = () => {
    if (!range) return;
    player.pause();
    const value = text.value.trim();
    edit.mutate(
      {
        mediaId: item.id,
        trim: { start: round(range.start, 2), end: round(range.end, 2) },
        crop: { x: needsCrop ? round(cropX, 3) : 0.5 },
        text: value ? { ...text, value } : undefined,
        plannedPostId,
      },
      { onSuccess: ({ jobId: id }) => router.replace(withParams(params, { job: id }), { scroll: false }) },
    );
  };

  if (jobId) {
    const leaveTo = returnTo ? { href: returnTo, label: "Back to your post" } : { href: "/tools", label: "Back to Tools" };
    const bottom =
      status === "failed" || status === "needs_input" ? (
        <Button onClick={() => router.replace(withParams(params, { job: null }), { scroll: false })}>Back to the editor</Button>
      ) : status === "done" && !returnTo ? (
        <ButtonLink href="/tools">Done, it&apos;s in your library</ButtonLink>
      ) : (
        <ButtonLink href={leaveTo.href} variant="secondary">{leaveTo.label}</ButtonLink>
      );
    return (
      <Screen bottom={bottom}>
        <NavBar back={back} title="Export" />
        <JobPanel
          jobId={jobId}
          what="your video"
          leaveNote={returnTo ? "You can leave, the video goes straight to your post." : "You can leave, the video lands in your library."}
        >
          {(done) => <ExportResult ids={resultMediaIds(done)} returning={Boolean(returnTo)} />}
        </JobPanel>
      </Screen>
    );
  }

  return (
    <Screen
      bottom={
        <>
          <Button onClick={exportVideo} disabled={!range || edit.isPending}>{edit.isPending ? "Starting export…" : "Export"}</Button>
          {edit.error ? <p role="alert" className="pt-1 text-center text-footnote text-bad">{edit.error.message}</p> : null}
        </>
      }
    >
      <NavBar back={back} title="Edit video" />
      <Segmented label="Editing tool" value={mode} options={MODES} onChange={setMode} />

      <EditorStage
        src={api.mediaUrl(item.id)}
        player={player}
        aspect={aspect}
        cropView={mode === "crop" && needsCrop}
        cropX={cropX}
        onCropX={setCropX}
        text={text}
      />

      <div className="flex items-center gap-3">
        <button type="button" onClick={player.toggle} aria-label={player.playing ? "Pause" : "Play"} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-raised active:scale-[0.95]">
          {player.playing ? <Pause className="size-5 fill-fg" strokeWidth={0} aria-hidden="true" /> : <Play className="ml-0.5 size-5 fill-fg" strokeWidth={0} aria-hidden="true" />}
        </button>
        <span className="text-subhead text-muted tabular-nums">
          <span className="text-fg">{clock(player.time)}</span> / {clock(duration)}
        </span>
      </div>

      {mode === "trim" ? (
        range ? (
          <TrimTrack
            duration={duration}
            range={range}
            time={player.time}
            minLength={Math.min(1, duration)}
            onChange={setTrim}
            onSeek={player.seek}
            onScrubStart={player.pause}
          />
        ) : (
          <Skeleton className="h-20 rounded-inner" />
        )
      ) : mode === "crop" ? (
        <CropPanel needsCrop={needsCrop} known={aspect !== null} cropX={cropX} onCropX={setCropX} />
      ) : (
        <TextPanel text={text} onChange={setText} />
      )}
    </Screen>
  );
}

const CROP_PRESETS = [
  { x: 0, label: "Left" },
  { x: 0.5, label: "Center" },
  { x: 1, label: "Right" },
];

function CropPanel({ needsCrop, known, cropX, onCropX }: { needsCrop: boolean; known: boolean; cropX: number; onCropX: (x: number) => void }) {
  if (!known) return <p className="text-subhead text-muted">Reading the video size…</p>;
  if (!needsCrop) {
    return (
      <div className="rounded-card bg-card p-4">
        <p className="text-body font-medium">Full frame</p>
        <p className="text-subhead text-muted">This video is already vertical, so it keeps the whole frame.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-subhead text-muted">Drag the frame to choose what stays in the vertical cut.</p>
      <div role="group" aria-label="Crop position" className="flex gap-2">
        {CROP_PRESETS.map((p) => (
          <Chip key={p.label} selected={Math.abs(cropX - p.x) < 0.01} onClick={() => onCropX(p.x)} className="h-11">
            {p.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function ExportResult({ ids, returning }: { ids: string[]; returning: boolean }) {
  const id = ids[0];
  if (returning) return <p className="text-subhead text-muted">Done. Taking you back to your post…</p>;
  if (!id) return <EmptyState pose="off" title="The export came back empty" body="Go back to the editor and export again." />;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-title3 font-semibold tracking-sub">Your video is ready</h2>
        <p className="text-subhead text-muted">It&apos;s saved in your library.</p>
      </div>
      <video src={api.mediaUrl(id)} playsInline controls preload="metadata" aria-label="Exported video" className="mx-auto aspect-[9/16] h-[min(52dvh,480px)] rounded-card bg-card object-cover" />
      <a href={api.mediaUrl(id)} download className={buttonClass("secondary", "md")}>
        Download
      </a>
    </section>
  );
}

const round = (x: number, digits: number) => Math.round(x * 10 ** digits) / 10 ** digits;

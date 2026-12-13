"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Pause, Play, Sparkles } from "lucide-react";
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
import { keys, useEdit, useEditSuggestion, useJob, useMedia } from "@/lib/queries";

type Mode = "trim" | "crop" | "text";
const MODES: { value: Mode; label: string }[] = [
  { value: "trim", label: "Taie" },
  { value: "crop", label: "Încadrează" },
  { value: "text", label: "Text" },
];

export function EditorScreen() {
  const { mediaId } = useParams<{ mediaId: string }>();
  const params = useSearchParams();
  const back = safeReturn(params.get("return")) ?? "/tools";
  const media = useMedia();
  const item = media.data?.find((m) => m.id === mediaId);

  if (media.isPending) {
    return (
      <Screen>
        <NavBar back={back} title="Editează video" />
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Se încarcă">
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
        <NavBar back={back} title="Editează video" />
        <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />
      </Screen>
    );
  }
  if (!item || !isVideo(item)) {
    return (
      <Screen bottom={<ButtonLink href="/tools">Înapoi la Unelte</ButtonLink>}>
        <NavBar back={back} title="Editează video" />
        <EmptyState
          pose="off"
          title={item ? "Doar video-urile se pot edita" : "Nu găsim video-ul"}
          body={item ? "Coperțile și pozele se deschid în bibliotecă." : "Poate a fost șters. Alege altul din Unelte."}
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
  const plannedPostId = params.get("post") ?? returnTo?.match(/^\/post\/([^/?#]+)/)?.[1] ?? undefined;
  const jobId = params.get("job");

  const [mode, setMode] = useState<Mode>("trim");
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [trim, setTrim] = useState<Range | null>(null);
  const [cropX, setCropX] = useState(0.5);
  const [text, setText] = useState<TextOverlay>({ value: "", position: "bottom", preset: "clean" });

  // The AI prepares the edit (trim, 9:16 center on her, text from the idea); the artist only adjusts.
  const suggestion = useEditSuggestion(item.id, plannedPostId);
  const touched = useRef(false);
  const tweak = <T,>(set: (v: T) => void) => (v: T) => {
    touched.current = true;
    set(v);
  };
  const s = suggestion.data;
  useEffect(() => {
    if (!s || touched.current) return;
    setTrim({ start: s.trim.start, end: s.trim.end });
    setCropX(s.crop.x);
    if (s.text.value) setText({ value: s.text.value, position: s.text.position, preset: s.text.preset });
  }, [s]);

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
    const leaveTo = returnTo ? { href: returnTo, label: "Înapoi la postare" } : { href: "/tools", label: "Înapoi la Unelte" };
    const bottom =
      status === "failed" || status === "needs_input" ? (
        <Button onClick={() => router.replace(withParams(params, { job: null }), { scroll: false })}>Înapoi la editor</Button>
      ) : status === "done" && !returnTo ? (
        <ButtonLink href="/tools">Gata, e în bibliotecă</ButtonLink>
      ) : (
        <ButtonLink href={leaveTo.href} variant="secondary">{leaveTo.label}</ButtonLink>
      );
    return (
      <Screen bottom={bottom}>
        <NavBar back={back} title="Export" />
        <JobPanel
          jobId={jobId}
          what="video-ul"
          leaveNote={returnTo ? "Poți ieși, video-ul ajunge direct în postare." : "Poți ieși, video-ul ajunge în bibliotecă."}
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
          <Button onClick={exportVideo} disabled={!range || edit.isPending}>{edit.isPending ? "Pornim exportul…" : "Exportă"}</Button>
          {edit.error ? <p role="alert" className="pt-1 text-center text-footnote text-bad">{edit.error.message}</p> : null}
        </>
      }
    >
      <NavBar back={back} title="Editează video" />
      <Segmented label="Unealtă" value={mode} options={MODES} onChange={setMode} />
      <SuggestionLine loading={suggestion.isPending} reason={s ? (mode === "trim" ? s.reasons.trim : mode === "crop" ? s.reasons.crop : s.reasons.text) : null} />

      <EditorStage
        src={api.mediaUrl(item.id)}
        player={player}
        aspect={aspect}
        cropView={mode === "crop" && needsCrop}
        cropX={cropX}
        onCropX={tweak(setCropX)}
        text={text}
      />

      <div className="flex items-center gap-3">
        <button type="button" onClick={player.toggle} aria-label={player.playing ? "Pauză" : "Redă"} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-raised active:scale-[0.95]">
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
            onChange={tweak(setTrim)}
            onSeek={player.seek}
            onScrubStart={player.pause}
          />
        ) : (
          <Skeleton className="h-20 rounded-inner" />
        )
      ) : mode === "crop" ? (
        <CropPanel needsCrop={needsCrop} known={aspect !== null} cropX={cropX} onCropX={tweak(setCropX)} />
      ) : (
        <TextPanel text={text} onChange={tweak(setText)} />
      )}
    </Screen>
  );
}

function SuggestionLine({ loading, reason }: { loading: boolean; reason: string | null }) {
  if (!loading && !reason) return null;
  return (
    <p className="-mt-1 flex items-start gap-2 px-1 text-footnote text-muted" aria-live="polite">
      <Sparkles className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="text-pretty">{loading ? "AI-ul pregătește tăietura, încadrarea și textul…" : reason}</span>
    </p>
  );
}

const CROP_PRESETS = [
  { x: 0, label: "Stânga" },
  { x: 0.5, label: "Centru" },
  { x: 1, label: "Dreapta" },
];

function CropPanel({ needsCrop, known, cropX, onCropX }: { needsCrop: boolean; known: boolean; cropX: number; onCropX: (x: number) => void }) {
  if (!known) return <p className="text-subhead text-muted">Citim dimensiunea video-ului…</p>;
  if (!needsCrop) {
    return (
      <div className="rounded-card bg-card p-4">
        <p className="text-body font-medium">Cadru întreg</p>
        <p className="text-subhead text-muted">Video-ul e deja vertical, rămâne întreg.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-subhead text-muted">Trage cadrul ca să alegi ce rămâne.</p>
      <div role="group" aria-label="Poziția cadrului" className="flex gap-2">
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
  if (returning) return <p className="text-subhead text-muted">Gata. Te ducem înapoi la postare…</p>;
  if (!id) return <EmptyState pose="off" title="Exportul a ieșit gol" body="Întoarce-te la editor și exportă din nou." />;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title3 font-semibold tracking-sub">Video-ul e gata</h2>
      <video src={api.mediaUrl(id)} playsInline controls preload="metadata" aria-label="Video exportat" className="mx-auto aspect-[9/16] h-[min(52dvh,480px)] rounded-card bg-card object-cover" />
      <a href={api.mediaUrl(id)} download className={buttonClass("secondary", "md")}>
        Descarcă
      </a>
    </section>
  );
}

const round = (x: number, digits: number) => Math.round(x * 10 ** digits) / 10 ** digits;

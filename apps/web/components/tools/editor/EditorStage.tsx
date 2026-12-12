"use client";

import { useRef } from "react";
import { Play } from "lucide-react";
import type { EditRequest } from "@bckstage/core/contracts";
import { cn } from "@/lib/utils";
import type { useVideoPlayback } from "./useVideoPlayback";

export type TextOverlay = NonNullable<EditRequest["text"]>;

/** 9:16 window width as a fraction of the source width (1 when the source is already vertical). */
export const frameFraction = (aspect: number) => Math.min(1, 9 / 16 / aspect);

type Props = {
  src: string;
  player: ReturnType<typeof useVideoPlayback>;
  /** Source width / height, once known. */
  aspect: number | null;
  /** Show the full frame with the draggable 9:16 window. */
  cropView: boolean;
  cropX: number;
  onCropX: (x: number) => void;
  text: TextOverlay;
};

/**
 * The preview. Outside crop mode it shows exactly what the export keeps
 * (the 9:16 window, the text); in crop mode it shows the full frame with the window on top.
 */
export function EditorStage({ src, player, aspect, cropView, cropX, onCropX, text }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x0: number; crop0: number; travel: number } | null>(null);
  const frame = aspect ? frameFraction(aspect) : 1;
  const left = cropX * (1 - frame) * 100;

  const onPointerDown = (e: React.PointerEvent) => {
    if (!cropView || frame >= 1) return;
    const width = box.current?.getBoundingClientRect().width ?? 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x0: e.clientX, crop0: cropX, travel: width * (1 - frame) };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.travel <= 0) return;
    onCropX(clamp01(d.crop0 + (e.clientX - d.x0) / d.travel));
  };
  const endDrag = () => {
    drag.current = null;
  };

  const onFrameKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const next = e.key === "ArrowLeft" ? cropX - step : e.key === "ArrowRight" ? cropX + step : e.key === "Home" ? 0 : e.key === "End" ? 1 : null;
    if (next === null) return;
    e.preventDefault();
    onCropX(clamp01(next));
  };

  return (
    <div
      ref={box}
      className={cn("@container relative max-w-full overflow-hidden bg-card", cropView ? "w-full touch-none select-none rounded-inner" : "self-center rounded-card")}
      style={cropView && aspect ? { aspectRatio: String(aspect) } : { aspectRatio: "9 / 16", height: "min(44dvh, 420px)" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <video
        {...player.videoProps}
        src={src}
        playsInline
        muted
        preload="metadata"
        aria-label="Previzualizare video"
        className="absolute inset-0 size-full"
        style={{ objectFit: cropView ? "contain" : "cover", objectPosition: `${cropX * 100}% 50%` }}
      />

      {cropView ? (
        <>
          <div aria-hidden="true" className="absolute inset-y-0 left-0 bg-bg/65" style={{ width: `${left}%` }} />
          <div aria-hidden="true" className="absolute inset-y-0 right-0 bg-bg/65" style={{ width: `${100 - left - frame * 100}%` }} />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Poziția cadrului"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(cropX * 100)}
            aria-valuetext={cropX < 0.34 ? "Stânga" : cropX > 0.66 ? "Dreapta" : "Centru"}
            onKeyDown={onFrameKey}
            className="absolute inset-y-0 cursor-grab rounded-inner border-2 border-fg outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:cursor-grabbing"
            style={{ left: `${left}%`, width: `${frame * 100}%` }}
          >
            <span aria-hidden="true" className="absolute top-1/2 -left-[3px] h-8 w-1 -translate-y-1/2 rounded-full bg-fg" />
            <span aria-hidden="true" className="absolute top-1/2 -right-[3px] h-8 w-1 -translate-y-1/2 rounded-full bg-fg" />
          </div>
        </>
      ) : (
        <>
          {text.value.trim() ? <TextPreview text={text} /> : null}
          <button
            type="button"
            onClick={player.toggle}
            aria-label={player.playing ? "Pauză" : "Redă"}
            className="absolute inset-0 flex items-center justify-center"
          >
            {!player.playing ? (
              <span className="flex size-14 items-center justify-center rounded-full bg-bg/55 backdrop-blur-sm">
                <Play className="ml-0.5 size-6 fill-fg" strokeWidth={0} aria-hidden="true" />
              </span>
            ) : null}
          </button>
        </>
      )}
    </div>
  );
}

const POSITION: Record<TextOverlay["position"], string> = {
  top: "top-[9%]",
  center: "top-1/2 -translate-y-1/2",
  bottom: "bottom-[11%]",
};

/** Live text overlay, sized relative to the frame (cqw) so it scales like the export. */
function TextPreview({ text }: { text: TextOverlay }) {
  return (
    <p aria-hidden="true" className={cn("pointer-events-none absolute inset-x-[7%] text-center break-words text-fg", POSITION[text.position])}>
      {text.preset === "subtitle" ? (
        <span className="rounded-[1.5cqw] bg-bg/75 box-decoration-clone px-[2.5cqw] py-[0.8cqw] text-[5.5cqw] leading-[1.6] font-medium">{text.value}</span>
      ) : text.preset === "bold" ? (
        <span className="text-[9.5cqw] leading-[1.05] font-extrabold tracking-[-0.03em] text-shadow-lg text-shadow-bg/50">{text.value}</span>
      ) : (
        <span className="text-[6.5cqw] leading-tight font-semibold tracking-[-0.01em] text-shadow-md text-shadow-bg/60">{text.value}</span>
      )}
    </p>
  );
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

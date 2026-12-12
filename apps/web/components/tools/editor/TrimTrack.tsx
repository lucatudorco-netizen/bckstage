"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { clock } from "../lib";
import type { Range } from "./useVideoPlayback";

type Handle = "start" | "end";

type Props = {
  duration: number;
  range: Range;
  time: number;
  /** Minimum clip length in seconds. */
  minLength: number;
  onChange: (range: Range) => void;
  /** Seek the preview while a handle or the playhead moves. */
  onSeek: (t: number) => void;
  onScrubStart: () => void;
};

/** Timeline with two draggable handles (pointer + keyboard) and a playhead. */
export function TrimTrack({ duration, range, time, minLength, onChange, onSeek, onScrubStart }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef<Handle | "playhead" | null>(null);

  const pct = (t: number) => `${(t / duration) * 100}%`;
  const timeAt = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return Math.min(duration, Math.max(0, ((clientX - rect.left) / rect.width) * duration));
  };

  const moveHandle = (handle: Handle, t: number) => {
    if (handle === "start") {
      const start = Math.min(Math.max(0, t), range.end - minLength);
      onChange({ ...range, start });
      onSeek(start);
    } else {
      const end = Math.max(Math.min(duration, t), range.start + minLength);
      onChange({ ...range, end });
      onSeek(end);
    }
  };

  const onPointerDown = (target: Handle | "playhead") => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = target;
    onScrubStart();
    if (target === "playhead") onSeek(clampToRange(timeAt(e.clientX)));
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const target = dragging.current;
    if (!target) return;
    if (target === "playhead") onSeek(clampToRange(timeAt(e.clientX)));
    else moveHandle(target, timeAt(e.clientX));
  };
  const onPointerUp = () => {
    dragging.current = null;
  };
  const clampToRange = (t: number) => Math.min(range.end, Math.max(range.start, t));

  const onKeyDown = (handle: Handle) => (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 1 : 0.1;
    const current = range[handle];
    const next =
      e.key === "ArrowLeft" || e.key === "ArrowDown" ? current - step
      : e.key === "ArrowRight" || e.key === "ArrowUp" ? current + step
      : e.key === "Home" ? 0
      : e.key === "End" ? duration
      : null;
    if (next === null) return;
    e.preventDefault();
    onScrubStart();
    moveHandle(handle, next);
  };

  const length = range.end - range.start;

  return (
    <div className="flex flex-col gap-2">
      {/* Outer padding keeps the 44pt handle hit areas inside the screen at both ends. */}
      <div className="px-[22px]">
        <div
          ref={track}
          className="relative h-14 touch-none select-none"
          onPointerDown={onPointerDown("playhead")}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div aria-hidden="true" className="absolute inset-y-1 -inset-x-[14px] rounded-inner bg-raised" />
          <div
            aria-hidden="true"
            className="absolute inset-y-1 border-y-[3px] border-fg bg-fg/10"
            style={{ left: pct(range.start), right: `calc(100% - ${pct(range.end)})` }}
          />
          <div aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-fg" style={{ left: pct(time) }} />
          <HandleKnob side="start" left={pct(range.start)} value={range.start} max={range.end - minLength} duration={duration} onPointerDown={onPointerDown("start")} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onKeyDown={onKeyDown("start")} />
          <HandleKnob side="end" left={pct(range.end)} value={range.end} min={range.start + minLength} duration={duration} onPointerDown={onPointerDown("end")} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onKeyDown={onKeyDown("end")} />
        </div>
      </div>
      <div className="flex items-center justify-between text-footnote tabular-nums">
        <span className="text-muted"><span className="text-dim">Început </span>{clock(range.start)}</span>
        <span className="font-semibold text-fg">clip de {clock(length)}</span>
        <span className="text-muted"><span className="text-dim">Sfârșit </span>{clock(range.end)}</span>
      </div>
    </div>
  );
}

type KnobProps = {
  side: Handle;
  left: string;
  value: number;
  min?: number;
  max?: number;
  duration: number;
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
};

function HandleKnob({ side, left, value, min = 0, max, duration, ...handlers }: KnobProps) {
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={side === "start" ? "Începutul clipului" : "Sfârșitul clipului"}
      aria-valuemin={Number(min.toFixed(1))}
      aria-valuemax={Number((max ?? duration).toFixed(1))}
      aria-valuenow={Number(value.toFixed(1))}
      aria-valuetext={clock(value)}
      className="group absolute inset-y-0 z-10 flex w-11 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-inner outline-none"
      style={{ left }}
      onPointerDown={handlers.onPointerDown}
      onPointerMove={handlers.onPointerMove}
      onPointerUp={handlers.onPointerUp}
      onPointerCancel={handlers.onPointerUp}
      onKeyDown={handlers.onKeyDown}
    >
      <span
        className={cn(
          "flex h-full w-3.5 items-center justify-center bg-fg transition-transform group-active:scale-y-105 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-fg",
          side === "start" ? "translate-x-[-7px] rounded-l-[6px]" : "translate-x-[7px] rounded-r-[6px]",
        )}
      >
        <span className="h-5 w-0.5 rounded-full bg-bg/60" />
      </span>
    </div>
  );
}

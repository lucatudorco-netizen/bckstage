"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Range = { start: number; end: number };
export type VideoMeta = { duration: number; width: number; height: number };

/**
 * Owns the editor's <video>: play/pause, a smooth playhead (rAF while playing),
 * metadata, and looping inside the trim range so the preview matches the export.
 */
export function useVideoPlayback(range: Range | null, onMeta: (meta: VideoMeta) => void) {
  const ref = useRef<HTMLVideoElement>(null);
  const rangeRef = useRef(range);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);

  useEffect(() => {
    rangeRef.current = range;
  }, [range]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const v = ref.current;
      const r = rangeRef.current;
      if (v) {
        if (r && v.currentTime >= r.end) v.currentTime = r.start;
        setTime(v.currentTime);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const seek = useCallback((t: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = t;
    setTime(t);
  }, []);

  const pause = useCallback(() => ref.current?.pause(), []);

  const toggle = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    if (!v.paused) return v.pause();
    const r = rangeRef.current;
    if (r && (v.currentTime < r.start || v.currentTime >= r.end - 0.05)) v.currentTime = r.start;
    void v.play().catch(() => setPlaying(false));
  }, []);

  /** Spread onto the <video>. */
  const videoProps = {
    ref,
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const v = e.currentTarget;
      onMeta({ duration: Number.isFinite(v.duration) ? v.duration : 0, width: v.videoWidth, height: v.videoHeight });
    },
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
    onSeeked: (e: React.SyntheticEvent<HTMLVideoElement>) => setTime(e.currentTarget.currentTime),
  };

  return { videoProps, playing, time, seek, pause, toggle };
}

/** Shared types of the video tools (ffmpeg/ffprobe, local, no API). */

export type ProbeResult = { durationSec: number | null; width: number | null; height: number | null; hasAudio: boolean };

/** A time range in seconds of the source video. */
export type Segment = { start: number; end: number };

export type TextOverlay = { value: string; position: "top" | "center" | "bottom"; preset: "clean" | "bold" | "subtitle" };

/** Optional progress callback: fraction 0..1 of the current ffmpeg pass. */
export type ProgressFn = (fraction: number) => void;

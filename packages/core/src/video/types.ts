export type ProbeResult = { durationSec: number | null; width: number | null; height: number | null; hasAudio: boolean };

export type Segment = { start: number; end: number };

export type TextOverlay = { value: string; position: "top" | "center" | "bottom"; preset: "clean" | "bold" | "subtitle" };

export type ProgressFn = (fraction: number) => void;

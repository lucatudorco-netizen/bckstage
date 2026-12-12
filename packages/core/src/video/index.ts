/**
 * Video tools for Backstage: local ffmpeg/ffprobe only (free, no API).
 * ffmpeg runs through `spawn` with argument arrays (see run.ts); user text is
 * passed to drawtext through temp files, never through the command line.
 *
 * Requirements: `ffmpeg` + `ffprobe` on PATH (or FFMPEG_PATH / FFPROBE_PATH).
 * Text overlays need an ffmpeg with drawtext (freetype) and a font: in Docker
 * `apt-get install ffmpeg fonts-dejavu-core`. Without them text is skipped.
 */
export type { ProbeResult, Segment, TextOverlay, ProgressFn } from "./types";
export { VideoError, type VideoErrorCode } from "./run";

export { probe } from "./probe";
export { extractFrames } from "./frames";
export { pickShortSegments, pickShortSegmentsDetailed, analyzeVideo, scoreWindows, selectSegments, type ScoredSegment, type VideoAnalysis } from "./segments";
export { renderVertical, type RenderVerticalOptions, OUT_W, OUT_H, MAX_CLIP_SEC } from "./render";
export { renderDemoCover, COVER_SIZE } from "./cover";
export { capabilities, type Capabilities } from "./capabilities";
export { TEXT_PRESETS, sanitizeText, wrapText, escapeFilterValue } from "./text";

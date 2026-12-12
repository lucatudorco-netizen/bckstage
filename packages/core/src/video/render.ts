/**
 * Vertical render: trim [start, end), crop a 9:16 window (cropX 0..1 picks its
 * horizontal position), scale to 1080x1920, optional text, H.264/AAC MP4 with
 * +faststart. Writes through a temp file; never touches the input.
 */
import { canDrawText } from "./capabilities";
import { assertReadableFile, withTempDir, writeOutput } from "./files";
import { probe } from "./probe";
import { FFMPEG, FFMPEG_BASE, run, VideoError } from "./run";
import { buildDrawtextFilters, TEXT_PRESETS } from "./text";
import type { ProgressFn, TextOverlay } from "./types";

export const OUT_W = 1080;
export const OUT_H = 1920;
/** Longest clip we render (TikTok/Shorts/Reels limits are 60–180 s). */
export const MAX_CLIP_SEC = 180;
const TARGET_ASPECT = 9 / 16;

export type RenderVerticalOptions = {
  start: number;
  end: number;
  cropX: number;
  text?: TextOverlay;
  onProgress?: ProgressFn;
  signal?: AbortSignal;
  timeoutMs?: number;
};

/** Filter chain (input label [0:v:0] → [vout]) for the 9:16 frame. Exported for tests. */
export function verticalFilter(src: { width: number; height: number }, cropX: number): string {
  const x = Number.isFinite(cropX) ? Math.min(1, Math.max(0, cropX)) : 0.5;
  const aspect = src.width / src.height;
  if (aspect >= TARGET_ASPECT * 0.85) {
    // Wide or near-9:16 source: cut a 9:16 window from the full height (or, if
    // slightly narrower than 9:16, trim top/bottom evenly).
    return (
      `[0:v:0]crop=w='min(iw,trunc(ih*9/16/2)*2)':h='min(ih,trunc(iw*16/9/2)*2)':x='(iw-ow)*${x.toFixed(4)}':y='(ih-oh)/2',` +
      `scale=${OUT_W}:${OUT_H}:flags=lanczos,setsar=1[base]`
    );
  }
  // Much taller than 9:16 (e.g. screen recordings): fit it, fill the sides with a blurred copy.
  return (
    `[0:v:0]split=2[bgsrc][fgsrc];` +
    `[bgsrc]scale=${OUT_W}:${OUT_H}:force_original_aspect_ratio=increase,crop=${OUT_W}:${OUT_H},boxblur=20:2[bg];` +
    `[fgsrc]scale=${OUT_W}:${OUT_H}:force_original_aspect_ratio=decrease:flags=lanczos,setsar=1[fg];` +
    `[bg][fg]overlay=x='(W-w)/2':y='(H-h)/2',setsar=1[base]`
  );
}

export async function renderVertical(input: string, output: string, opts: RenderVerticalOptions): Promise<void> {
  await assertReadableFile(input);
  const info = await probe(input);
  if (info.width === null || info.height === null) {
    throw new VideoError("invalid_input", "This file has no video track.", { command: `no video stream: ${input}` });
  }
  const total = info.durationSec ?? Number.POSITIVE_INFINITY;
  const start = Math.max(0, Number.isFinite(opts.start) ? opts.start : 0);
  const end = Math.min(total, Number.isFinite(opts.end) ? opts.end : total);
  const dur = end - start;
  if (!(dur > 0.1)) throw new VideoError("invalid_input", "The selected part of the video is empty.", { command: `bad range ${opts.start}-${opts.end} of ${total}` });
  if (dur > MAX_CLIP_SEC + 0.01) throw new VideoError("invalid_input", `Clips can be at most ${MAX_CLIP_SEC / 60} minutes long.`, { command: `range too long: ${dur}s` });

  await withTempDir(async (tmp) => {
    const chain: string[] = [verticalFilter({ width: info.width as number, height: info.height as number }, opts.cropX)];
    let last = "base";

    if (opts.text && opts.text.value.trim()) {
      const fonts = await canDrawText();
      if (fonts) {
        const style = TEXT_PRESETS[opts.text.preset] ?? TEXT_PRESETS.clean;
        const draws = await buildDrawtextFilters({
          value: opts.text.value,
          position: opts.text.position,
          style,
          fonts,
          frame: { width: OUT_W, height: OUT_H },
          tmpDir: tmp,
        });
        if (draws.length) {
          chain.push(`[${last}]${draws.join(",")}[txt]`);
          last = "txt";
        }
      }
    }
    chain.push(`[${last}]format=yuv420p[vout]`);

    const audio = info.hasAudio ? ["-map", "0:a:0", "-c:a", "aac", "-b:a", "128k", "-ac", "2"] : ["-an"];

    await writeOutput(output, [input], async (tmpOut) => {
      await run(
        FFMPEG,
        [
          ...FFMPEG_BASE,
          "-loglevel", "error",
          "-nostats",
          "-progress", "pipe:1",
          // Input seek + re-encode is frame accurate.
          "-ss", start.toFixed(3),
          "-i", input,
          "-t", dur.toFixed(3),
          "-filter_complex", chain.join(";"),
          "-map", "[vout]",
          ...audio,
          "-c:v", "libx264",
          "-preset", "veryfast",
          "-crf", "20",
          "-profile:v", "high",
          "-pix_fmt", "yuv420p",
          "-fpsmax", "60",
          "-map_metadata", "-1",
          "-movflags", "+faststart",
          "-f", "mp4",
          tmpOut,
        ],
        {
          timeoutMs: opts.timeoutMs ?? 120_000 + dur * 10_000,
          collectStdout: false,
          signal: opts.signal,
          onStdoutLine: (line) => {
            if (!opts.onProgress) return;
            // -progress reports out_time_us (and out_time_ms, which is also µs).
            const m = /^out_time_us=(\d+)/.exec(line);
            if (m) opts.onProgress(Math.min(1, Number(m[1]) / 1e6 / dur));
            else if (line === "progress=end") opts.onProgress(1);
          },
        },
      );
    });
  });
}

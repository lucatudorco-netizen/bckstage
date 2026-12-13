import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { probe } from "./probe";
import { FFMPEG, FFMPEG_BASE, run, VideoError } from "./run";

const MAX_FRAMES = 12;
const MAX_WIDTH = 768;

const nonEmpty = (p: string) => stat(p).then(
  (s) => s.size > 0,
  () => false,
);

async function grab(input: string, at: number, out: string): Promise<boolean> {
  await run(
    FFMPEG,
    [
      ...FFMPEG_BASE,
      "-loglevel", "error",
      "-ss", at.toFixed(3),
      "-i", input,
      "-frames:v", "1",
      "-an",
      "-vf", `scale='min(${MAX_WIDTH},iw)':-2:flags=lanczos,format=yuvj420p`,
      "-q:v", "3",
      out,
    ],
    { timeoutMs: 60_000 },
  ).catch(() => {});
  return nonEmpty(out);
}

export async function extractFrames(absPath: string, outDir: string, count: number, opts: { firstAt?: number } = {}): Promise<string[]> {
  const info = await probe(absPath);
  if (info.width === null) throw new VideoError("invalid_input", "Fișierul nu are imagine video.", { command: `no video stream: ${absPath}` });
  const n = Math.max(1, Math.min(MAX_FRAMES, Math.floor(count) || 1));
  await mkdir(outDir, { recursive: true });

  const dur = info.durationSec ?? 0;
  const paths: string[] = [];
  for (let i = 0; i < n; i++) {
    const out = path.join(outDir, `frame-${String(i + 1).padStart(2, "0")}.jpg`);
    await rm(out, { force: true });
    const spread = dur > 0 ? Math.min(dur * ((i + 0.5) / n), Math.max(0, dur - 0.2)) : 0;
    const at = i === 0 && opts.firstAt !== undefined ? Math.min(opts.firstAt, Math.max(0, dur - 0.2)) : spread;
    let ok = await grab(absPath, at, out);
    if (!ok && at > 0) ok = await grab(absPath, at / 2, out);
    if (!ok) ok = await grab(absPath, 0, out);
    if (ok) paths.push(out);
  }
  if (paths.length === 0) throw new VideoError("failed", "N-am putut citi cadre din video.", { command: `extractFrames ${absPath}` });
  return paths;
}

/** One still at `at` seconds (falls back to the first frame), for gallery thumbnails. */
export async function extractThumb(absPath: string, out: string, at = 1): Promise<boolean> {
  await mkdir(path.dirname(out), { recursive: true });
  return (await grab(absPath, at, out)) || grab(absPath, 0, out);
}

/** Frames at given times (seconds); returns only the ones that could be read, with their time. */
export async function extractFramesAt(absPath: string, outDir: string, times: number[]): Promise<{ at: number; path: string }[]> {
  await mkdir(outDir, { recursive: true });
  const out: { at: number; path: string }[] = [];
  for (const [i, at] of times.entries()) {
    const p = path.join(outDir, `at-${String(i + 1).padStart(2, "0")}.jpg`);
    if (await grab(absPath, at, p)) out.push({ at, path: p });
  }
  return out;
}

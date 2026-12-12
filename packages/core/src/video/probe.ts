import { assertReadableFile } from "./files";
import { FFPROBE, run, VideoError } from "./run";
import type { ProbeResult } from "./types";

type FfprobeStream = {
  codec_type?: string;
  width?: number;
  height?: number;
  duration?: string;
  tags?: Record<string, string>;
  side_data_list?: Array<{ side_data_type?: string; rotation?: number | string }>;
  disposition?: { attached_pic?: number };
};
type FfprobeJson = { streams?: FfprobeStream[]; format?: { duration?: string } };

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number.parseFloat(v) : Number.NaN;
  return Number.isFinite(n) ? n : null;
};

/** Rotation in degrees from the display matrix side data (new) or the `rotate` tag (old muxers). */
function rotationOf(s: FfprobeStream): number {
  for (const sd of s.side_data_list ?? []) {
    const r = num(sd.rotation);
    if (r !== null) return r;
  }
  return num(s.tags?.rotate) ?? 0;
}

/**
 * ffprobe metadata. Width/height are the *display* size: phone videos stored
 * landscape with a 90/270 rotation are reported portrait (ffmpeg autorotates
 * when decoding, so filters see the same size).
 */
export async function probe(absPath: string, opts: { timeoutMs?: number } = {}): Promise<ProbeResult> {
  await assertReadableFile(absPath);
  const { stdout } = await run(FFPROBE, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", absPath], {
    timeoutMs: opts.timeoutMs ?? 30_000,
  }).catch((e: unknown) => {
    if (e instanceof VideoError && e.code === "failed") {
      throw new VideoError("invalid_input", "This file doesn't look like a video we can read.", { stderrTail: e.stderrTail, command: e.command, exitCode: e.exitCode });
    }
    throw e;
  });

  let json: FfprobeJson;
  try {
    json = JSON.parse(stdout) as FfprobeJson;
  } catch (e) {
    throw new VideoError("invalid_input", "This file doesn't look like a video we can read.", { command: "ffprobe json parse", cause: e });
  }

  const streams = json.streams ?? [];
  const video = streams.find((s) => s.codec_type === "video" && !s.disposition?.attached_pic) ?? streams.find((s) => s.codec_type === "video");
  const hasAudio = streams.some((s) => s.codec_type === "audio");

  let width = num(video?.width);
  let height = num(video?.height);
  if (video && width !== null && height !== null) {
    const rot = ((Math.round(rotationOf(video)) % 360) + 360) % 360;
    if (rot === 90 || rot === 270) [width, height] = [height, width];
  }

  const durationSec = num(json.format?.duration) ?? num(video?.duration) ?? null;
  return { durationSec: durationSec !== null && durationSec > 0 ? durationSec : null, width, height, hasAudio };
}

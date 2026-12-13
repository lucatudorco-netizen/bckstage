/** Joins rendered vertical parts into one clip, with the original sound or a window of one of the artist's songs. */
import { probe } from "./probe";
import { FFMPEG, FFMPEG_BASE, run } from "./run";

const FADE = 0.06;

/** Start (s) of the `len`-second window with the highest sustained loudness: the chorus, in a song file. */
export function findChorus(loudness: number[] | null, len: number, opts: { skip?: number } = {}): number {
  if (!loudness?.length) return 0;
  const n = loudness.length;
  const w = Math.max(1, Math.min(n, Math.round(len)));
  const skip = Math.min(opts.skip ?? 8, Math.max(0, n - w));
  let best = skip;
  let bestSum = Number.NEGATIVE_INFINITY;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += loudness[i] ?? -60;
    if (i >= w) sum -= loudness[i - w] ?? -60;
    const start = i - w + 1;
    if (start >= skip && sum > bestSum) {
      bestSum = sum;
      best = start;
    }
  }
  return best;
}

export type StitchSound = { mode: "original" } | { mode: "song"; path: string; startSec: number };

/**
 * Concatenates same-size vertical parts (re-encoded, so mixed audio/no-audio parts are fine).
 * Original sound gets tiny fades at every cut; a song replaces the sound, faded in and out.
 */
export async function stitch(parts: string[], out: string, sound: StitchSound = { mode: "original" }): Promise<void> {
  const infos = await Promise.all(parts.map((p) => probe(p)));
  const durs = infos.map((i) => i.durationSec ?? 0);
  const total = durs.reduce((a, b) => a + b, 0);
  const inputs: string[] = [];
  for (const p of parts) inputs.push("-i", p);
  const graph: string[] = [];
  const concatIn: string[] = [];
  parts.forEach((_, i) => {
    const d = durs[i]!;
    graph.push(`[${i}:v:0]setpts=PTS-STARTPTS,fps=30,scale=1080:1920,setsar=1,format=yuv420p[v${i}]`);
    if (sound.mode === "original") {
      if (infos[i]!.hasAudio) {
        graph.push(
          `[${i}:a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,afade=t=in:d=${FADE},afade=t=out:st=${Math.max(0, d - FADE).toFixed(3)}:d=${FADE}[a${i}]`,
        );
      } else {
        graph.push(`anullsrc=r=48000:cl=stereo,atrim=0:${d.toFixed(3)}[a${i}]`);
      }
      concatIn.push(`[v${i}][a${i}]`);
    } else {
      concatIn.push(`[v${i}]`);
    }
  });
  const maps: string[] = [];
  if (sound.mode === "original") {
    graph.push(`${concatIn.join("")}concat=n=${parts.length}:v=1:a=1[vout][araw]`);
    graph.push(`[araw]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);
    maps.push("-map", "[vout]", "-map", "[aout]");
  } else {
    const si = parts.length;
    inputs.push("-ss", sound.startSec.toFixed(3), "-t", (total + 0.5).toFixed(3), "-i", sound.path);
    graph.push(`${concatIn.join("")}concat=n=${parts.length}:v=1:a=0[vout]`);
    const fadeOut = Math.min(0.8, total / 4);
    graph.push(
      `[${si}:a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,atrim=0:${total.toFixed(3)},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, total - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`,
    );
    maps.push("-map", "[vout]", "-map", "[aout]");
  }
  await run(
    FFMPEG,
    [
      ...FFMPEG_BASE,
      "-loglevel", "error",
      ...inputs,
      "-filter_complex", graph.join(";"),
      ...maps,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "160k",
      "-t", total.toFixed(3),
      "-movflags", "+faststart",
      out,
    ],
    { timeoutMs: 5 * 60_000 },
  );
}

/** Black stretches (fades, end screens) as [start, end] seconds. */
export async function detectBlack(absPath: string): Promise<[number, number][]> {
  const out: [number, number][] = [];
  const re = /black_start:([\d.]+)\s+black_end:([\d.]+)/;
  await run(
    FFMPEG,
    ["-hide_banner", "-nostdin", "-nostats", "-loglevel", "info", "-i", absPath, "-an", "-vf", "scale=320:-2,blackdetect=d=0.15:pix_th=0.10", "-f", "null", "-"],
    {
      timeoutMs: 180_000,
      collectStdout: false,
      onStderrLine: (line) => {
        const m = re.exec(line);
        if (m) out.push([Number(m[1]), Number(m[2])]);
      },
    },
  ).catch(() => {});
  return out;
}

/** Moves a moment's edges off black stretches (keeps it if that would leave less than 1.5 s). */
export function avoidBlack(m: { start: number; end: number }, blacks: [number, number][]): { start: number; end: number } {
  let { start, end } = m;
  for (const [bs, be] of blacks) {
    if (be <= start || bs >= end) continue;
    if (bs <= start + 0.05) start = Math.max(start, be + 0.05);
    else if (be >= end - 0.05) end = Math.min(end, bs - 0.05);
    else if (bs - start >= end - be) end = bs - 0.05;
    else start = be + 0.05;
  }
  return end - start >= 1.5 ? { start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100 } : m;
}

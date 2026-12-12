/**
 * Auto shorts: find the 3–5 most energetic, non-overlapping 15–30 s moments.
 *
 * One ffmpeg decode pass measures
 *  - momentary loudness (ebur128, 10 values/s → mean per 1 s window), and
 *  - scene cuts (select='gt(scene,0.4)' + showinfo, on a 320 px copy).
 * Each 1 s window gets an energy score (loudness level + loudness rise + cut
 * density). Cores = the `count` non-overlapping `min`-second windows with the
 * highest total energy (small DP); each is grown towards `max` while its
 * neighbours stay energetic, and its start is snapped to a nearby scene cut. No audio → cut density only; nothing usable → evenly spaced.
 */
import { probe } from "./probe";
import { FFMPEG, run, VideoError } from "./run";
import type { ProgressFn, Segment } from "./types";

export type ScoredSegment = Segment & { score: number };
export type VideoAnalysis = {
  durationSec: number;
  /** Mean momentary loudness (LUFS, floored at -60) per 1 s window, or null without audio. */
  loudness: number[] | null;
  /** Scene cut times in seconds. */
  sceneCuts: number[];
};

/** Analysis only looks at the first 20 minutes (artist uploads are clips, not concerts). */
export const MAX_ANALYSIS_SEC = 20 * 60;
const SILENCE_LUFS = -60;
const SCENE_THRESHOLD = 0.4;
const SNAP_RADIUS_SEC = 2;
const GAP_SEC = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const idx = clamp((s.length - 1) * p, 0, s.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return (s[lo] ?? 0) + ((s[hi] ?? 0) - (s[lo] ?? 0)) * (idx - lo);
}

/** Single decode pass: loudness per second + scene cuts. */
export async function analyzeVideo(absPath: string, opts: { onProgress?: ProgressFn; signal?: AbortSignal } = {}): Promise<VideoAnalysis> {
  const info = await probe(absPath);
  if (info.durationSec === null) throw new VideoError("invalid_input", "We couldn't read the length of this video.", { command: `no duration: ${absPath}` });
  const hasVideo = info.width !== null;
  const durationSec = Math.min(info.durationSec, MAX_ANALYSIS_SEC);
  const windows = Math.max(1, Math.ceil(durationSec));

  const graph: string[] = [];
  const maps: string[] = [];
  if (hasVideo) {
    graph.push(`[0:v:0]scale=320:-2,select='eq(n,0)+gt(scene,${SCENE_THRESHOLD})',showinfo[v]`);
    // Frame 0 always passes: a null output with zero frames makes ffmpeg fail.
    maps.push("-map", "[v]");
  }
  if (info.hasAudio) {
    graph.push("[0:a:0]ebur128=framelog=info[a]");
    maps.push("-map", "[a]");
  }
  if (graph.length === 0) return { durationSec, loudness: null, sceneCuts: [] };

  const sums = new Array<number>(windows).fill(0);
  const counts = new Array<number>(windows).fill(0);
  const cuts: number[] = [];
  let lastReport = 0;
  const report = (t: number) => {
    if (!opts.onProgress || t - lastReport < 1) return;
    lastReport = t;
    opts.onProgress(clamp(t / durationSec, 0, 1));
  };

  const loudRe = /\bt:\s*([\d.]+)\s+TARGET:.*?\bM:\s*(-?[\d.]+|-?inf|nan)/i;
  const sceneRe = /Parsed_showinfo.*\bpts_time:\s*(-?[\d.]+)/;

  await run(
    FFMPEG,
    ["-hide_banner", "-nostdin", "-nostats", "-loglevel", "info", "-t", String(durationSec), "-i", absPath, "-filter_complex", graph.join(";"), ...maps, "-f", "null", "-"],
    {
      timeoutMs: 120_000 + durationSec * 1_500,
      collectStdout: false,
      signal: opts.signal,
      onStderrLine: (line) => {
        const m = loudRe.exec(line);
        if (m) {
          const t = Number.parseFloat(m[1] ?? "");
          const raw = Number.parseFloat(m[2] ?? "");
          const lufs = Number.isFinite(raw) ? Math.max(raw, SILENCE_LUFS) : SILENCE_LUFS;
          if (Number.isFinite(t)) {
            // M at time t covers [t-0.4, t]; attribute it to the window holding its centre.
            const w = clamp(Math.floor(t - 0.2), 0, windows - 1);
            sums[w] = (sums[w] ?? 0) + lufs;
            counts[w] = (counts[w] ?? 0) + 1;
            report(t);
          }
          return;
        }
        const s = sceneRe.exec(line);
        if (s) {
          const t = Number.parseFloat(s[1] ?? "");
          if (Number.isFinite(t) && t > 0.2 && t < durationSec) cuts.push(round2(t));
          report(t);
        }
      },
    },
  );
  opts.onProgress?.(1);

  const loudness = info.hasAudio ? sums.map((sum, i) => ((counts[i] ?? 0) > 0 ? sum / (counts[i] ?? 1) : SILENCE_LUFS)) : null;
  return { durationSec, loudness, sceneCuts: [...new Set(cuts)].sort((a, b) => a - b) };
}

/** Energy score in 0..1 per 1 s window. Returns null when nothing distinguishes the windows. */
export function scoreWindows(a: VideoAnalysis): number[] | null {
  const n = Math.max(1, Math.ceil(a.durationSec));
  const cutsPer = new Array<number>(n).fill(0);
  for (const c of a.sceneCuts) {
    const w = clamp(Math.floor(c), 0, n - 1);
    cutsPer[w] = (cutsPer[w] ?? 0) + 1;
  }
  // Smooth cut density so a cut also lifts its neighbours a little.
  const dens = cutsPer.map((_, i) => 0.25 * (cutsPer[i - 1] ?? 0) + 0.5 * (cutsPer[i] ?? 0) + 0.25 * (cutsPer[i + 1] ?? 0));
  const densMax = Math.max(...dens);
  const sceneN = densMax > 0 ? dens.map((d) => d / densMax) : null;

  let loudN: number[] | null = null;
  let riseN: number[] | null = null;
  if (a.loudness) {
    const lo = percentile(a.loudness, 0.1);
    const hi = percentile(a.loudness, 0.95);
    if (hi - lo >= 1.5) {
      loudN = a.loudness.map((l) => clamp((l - lo) / (hi - lo), 0, 1));
      // Rises (drops, chorus hits): loudness gain vs. 2 s earlier.
      const rise = a.loudness.map((l, i) => Math.max(0, l - (a.loudness?.[Math.max(0, i - 2)] ?? l)));
      const riseHi = percentile(rise, 0.95);
      riseN = riseHi > 0 ? rise.map((r) => clamp(r / riseHi, 0, 1)) : null;
    }
  }

  if (!loudN && !sceneN) return null;
  return Array.from({ length: n }, (_, i) => {
    if (!loudN) return sceneN?.[i] ?? 0;
    const l = loudN[i] ?? 0;
    const r = riseN?.[i] ?? 0;
    const s = sceneN?.[i] ?? 0;
    return sceneN ? 0.65 * l + 0.15 * r + 0.2 * s : 0.8 * l + 0.2 * r;
  });
}

export type SelectOptions = { min: number; max: number; count: number; gap?: number };

/** Default number of shorts by length: <2 min → 3, <4 min → 4, else 5. */
export function defaultCount(durationSec: number): number {
  return durationSec < 120 ? 3 : durationSec < 240 ? 4 : 5;
}

/** Max segments of `min` seconds (with gaps) that fit. */
function fitCount(durationSec: number, min: number, gap: number, wanted: number): number {
  return Math.max(1, Math.min(wanted, Math.floor((durationSec + gap) / (min + gap))));
}

/**
 * Pure selection over precomputed scores (exported for tests). Returns
 * segments best-first. `scores` may be null → evenly spaced.
 */
export function selectSegments(durationSec: number, scores: number[] | null, sceneCuts: number[], opts: SelectOptions): ScoredSegment[] {
  const dur = durationSec;
  const gap = opts.gap ?? GAP_SEC;
  const min = Math.max(1, opts.min);
  const max = Math.max(min, opts.max);
  if (dur <= min) return [{ start: 0, end: round2(dur), score: 1 }];
  const count = fitCount(dur, min, gap, opts.count);

  const taken: Segment[] = [];
  const free = (s: number, e: number) => s >= 0 && e <= dur + 1e-6 && taken.every((t) => e + gap <= t.start + 1e-6 || s >= t.end + gap - 1e-6);

  const snapStart = (seg: Segment): Segment => {
    let best: Segment | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const c of sceneCuts) {
      const d = Math.abs(c - seg.start);
      if (d > SNAP_RADIUS_SEC || d < 0.05 || d >= bestDist) continue;
      const end = Math.min(dur, clamp(seg.end, c + min, c + max));
      if (end - c < min - 1e-6) continue;
      // Ignore the segment itself when checking overlap.
      const idx = taken.indexOf(seg);
      if (idx >= 0) taken.splice(idx, 1);
      const ok = free(c, end);
      if (idx >= 0) taken.splice(idx, 0, seg);
      if (!ok) continue;
      best = { start: c, end };
      bestDist = d;
    }
    return best ?? seg;
  };

  if (!scores) {
    const slot = dur / count;
    let len = clamp(slot - gap, min, max);
    const out: ScoredSegment[] = [];
    if (len * count + gap * (count - 1) > dur + 1e-6) len = min;
    const step = count > 1 ? (dur - len) / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const start = count > 1 && len === min ? i * step : clamp(i * slot + (slot - len) / 2, 0, dur - len);
      const seg: Segment = { start, end: start + len };
      taken.push(seg);
    }
    for (const seg of [...taken]) {
      const snapped = snapStart(seg);
      Object.assign(seg, snapped);
      out.push({ start: round2(seg.start), end: round2(seg.end), score: 0 });
    }
    return out;
  }

  const n = scores.length;
  const prefix = [0];
  for (let i = 0; i < n; i++) prefix.push((prefix[i] ?? 0) + (scores[i] ?? 0));
  /** Mean score over [s, e) using whole windows (partial windows count fully). */
  const mean = (s: number, e: number) => {
    const a = clamp(Math.floor(s), 0, n);
    const b = clamp(Math.ceil(e), a + 1, n);
    return ((prefix[b] ?? 0) - (prefix[a] ?? 0)) / Math.max(1, b - a);
  };

  // 1) Cores: `count` non-overlapping `min`-second windows with the highest total
  //    energy (DP over whole-second starts, so greedy picks can't fragment the timeline).
  const coreLen = Math.ceil(min);
  const span = coreLen + Math.ceil(gap);
  const lastStart = Math.floor(dur - min + 1e-6);
  const val = (s: number) => mean(s, s + min);
  const NEG = Number.NEGATIVE_INFINITY;
  let cores: number[] = [];
  for (let k = count; k >= 1 && cores.length === 0; k--) {
    // dp[j][i]: best total with j cores starting at >= i.
    const dp: number[][] = Array.from({ length: k + 1 }, (_, j) => new Array<number>(lastStart + 2 + span).fill(j === 0 ? 0 : NEG));
    for (let j = 1; j <= k; j++) {
      const row = dp[j] as number[];
      const prev = dp[j - 1] as number[];
      for (let i = lastStart; i >= 0; i--) {
        const take = (prev[i + span] ?? (j - 1 === 0 ? 0 : NEG)) + val(i);
        row[i] = Math.max(row[i + 1] ?? NEG, take);
      }
    }
    if ((dp[k]?.[0] ?? NEG) === NEG) continue;
    const picked: number[] = [];
    let i = 0;
    for (let j = k; j >= 1 && i <= lastStart; ) {
      const row = dp[j] as number[];
      if ((row[i] ?? NEG) > (row[i + 1] ?? NEG) + 1e-12 || i === lastStart) {
        picked.push(i);
        i += span;
        j--;
      } else i++;
    }
    if (picked.length === k) cores = picked;
  }

  // 2) Best core first: grow towards `max` while neighbouring seconds stay
  //    energetic, then snap the start to a nearby scene cut.
  const segs: Segment[] = cores.map((s) => ({ start: s, end: s + min }));
  taken.push(...segs);
  const order = [...segs].sort((a, b) => val(b.start) - val(a.start));
  for (const seg of order) {
    const idx = taken.indexOf(seg);
    taken.splice(idx, 1);
    let lo = seg.start;
    let hi = seg.end;
    const threshold = 0.6 * val(seg.start);
    while (hi - lo < max - 1e-6) {
      const room = max - (hi - lo);
      const leftStep = Math.min(1, lo, room);
      const rightStep = Math.min(1, dur - hi, room);
      const left = leftStep > 0.01 && free(lo - leftStep, hi) ? (scores[Math.floor(lo - leftStep)] ?? 0) : NEG;
      const right = rightStep > 0.01 && free(lo, hi + rightStep) ? (scores[Math.min(n - 1, Math.floor(hi))] ?? 0) : NEG;
      const pick = Math.max(left, right);
      if (pick === NEG || pick < threshold) break;
      if (left >= right) lo -= leftStep;
      else hi += rightStep;
    }
    const grown = { start: lo, end: hi };
    taken.splice(idx, 0, grown);
    const snapped = snapStart(grown);
    Object.assign(grown, snapped);
    Object.assign(seg, grown);
  }
  const result: ScoredSegment[] = order.map((seg) => ({
    start: round2(seg.start),
    end: round2(seg.end),
    score: Math.round(mean(seg.start, seg.end) * 1000) / 1000,
  }));
  return result;
}

/** Like pickShortSegments, with scores (best-first) and progress. */
export async function pickShortSegmentsDetailed(
  absPath: string,
  opts: { min?: number; max?: number; count?: number; onProgress?: ProgressFn; signal?: AbortSignal } = {},
): Promise<ScoredSegment[]> {
  const min = opts.min ?? 15;
  const max = opts.max ?? 30;
  const analysis = await analyzeVideo(absPath, { onProgress: opts.onProgress, signal: opts.signal });
  const count = clamp(Math.round(opts.count ?? defaultCount(analysis.durationSec)), 1, 5);
  return selectSegments(analysis.durationSec, scoreWindows(analysis), analysis.sceneCuts, { min, max, count });
}

/** 3–5 non-overlapping min–max s segments, best first. Shorter than `min` → the whole video. */
export async function pickShortSegments(absPath: string, opts: { min?: number; max?: number; count?: number } = {}): Promise<Segment[]> {
  const segs = await pickShortSegmentsDetailed(absPath, opts);
  return segs.map(({ start, end }) => ({ start, end }));
}

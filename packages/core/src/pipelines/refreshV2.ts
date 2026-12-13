import { mkdir, rm, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { isLive } from "../config";
import type { RefreshMoment, RefreshResult, RefreshSound, RefreshVariant } from "../contracts";
import { pickMoments, type MomentClip, type PickedMoments } from "../agents/pickMoments";
import { tidySentence } from "../agents/shared";
import { db } from "../db/client";
import { media, plannedPosts } from "../db/schema";
import { cuesToText } from "../integrations/scrapecreators";
import { JobFailure, type JobRun } from "../jobs/run";
import { prepareUpload, uploadRoot } from "../services/media";
import { analyzeVideo, avoidBlack, detectBlack, extractFramesAt, findChorus, probe, renderVertical, scoreWindows, selectSegments, stitch, type VideoAnalysis } from "../video";

export type RefreshV2Input = {
  artistId: string;
  mediaIds: string[];
  brief: string | null;
  sound: RefreshSound | null;
  plannedPostId: string | null;
  count: number;
};

type MediaRow = typeof media.$inferSelect;
type Clip = { row: MediaRow; abs: string; letter: string; analysis: VideoAnalysis; blacks: [number, number][] };
type Moment = RefreshMoment & { centerX: number };
type Plan = { moments: Moment[]; variants: { title: string; momentIndexes: number[]; hook: string; why: string; sound: "original" | "song" }[] };

const FRAMES_PER_CLIP = 8;
const MIN_TOTAL = 8;
const MAX_TOTAL = 15;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r2 = (v: number) => Math.round(v * 100) / 100;
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Loudness per second → one digit 0..9 per second (relative to this clip), in rows of 30. */
export function energyDigits(loudness: number[] | null): string | null {
  if (!loudness?.length) return null;
  const sorted = [...loudness].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.1)] ?? -60;
  const hi = sorted[sorted.length - 1] ?? lo;
  const digits = loudness.map((l) => (hi - lo < 1 ? 5 : Math.round(clamp((l - lo) / (hi - lo), 0, 1) * 9)));
  const rows: string[] = [];
  for (let i = 0; i < digits.length; i += 30) rows.push(`${mmss(i)} ${digits.slice(i, i + 30).join("")}`);
  return rows.join("\n");
}

/** Without the AI: the loudest, busiest windows of each clip, one per variant. */
function fallbackPlan(clips: Clip[], count: number): Plan {
  const moments: Moment[] = [];
  for (const c of clips) {
    const segs = selectSegments(c.analysis.durationSec, scoreWindows(c.analysis), c.analysis.sceneCuts, { min: 8, max: 12, count: Math.min(3, count) });
    for (const seg of segs.sort((a, b) => b.score - a.score)) {
      const s = avoidBlack(seg, c.blacks);
      moments.push({
        mediaId: c.row.id,
        start: s.start,
        end: s.end,
        centerX: 0.5,
        reason: `${mmss(s.start)}–${mmss(s.end)}: cel mai mult sunet și mișcare din „${c.row.title ?? "clip"}”`,
      });
    }
  }
  const variants: Plan["variants"] = [];
  for (let i = 0; i < Math.min(count, moments.length); i++) {
    const m = moments[i]!;
    variants.push({ title: `Momentul ${i + 1}`, momentIndexes: [i], hook: "Începe direct cu momentul cel mai puternic.", why: "Ales după energia sunetului și tăieturile de scenă.", sound: "original" });
  }
  return { moments, variants };
}

/** Makes the AI's plan safe: moments inside their files, variants 8–15 s, at most `count`. */
function normalize(raw: PickedMoments, clips: Clip[], count: number, songMode: "original" | "song"): Plan | null {
  const byLetter = new Map(clips.map((c) => [c.letter.toUpperCase(), c]));
  const moments: Moment[] = [];
  const indexMap = new Map<number, number>();
  raw.moments.forEach((m, i) => {
    const clip = byLetter.get(m.clip.trim().toUpperCase());
    if (!clip) return;
    const dur = clip.analysis.durationSec;
    const start = clamp(m.start, 0, Math.max(0, dur - 1.5));
    const end = clamp(m.end, start + 1.5, dur);
    if (end - start < 1.5) return;
    const safe = avoidBlack({ start, end }, clip.blacks);
    indexMap.set(i, moments.length);
    moments.push({ mediaId: clip.row.id, start: r2(safe.start), end: r2(safe.end), centerX: clamp(m.centerX, 0, 1), reason: tidySentence(m.reason) });
  });
  if (!moments.length) return null;
  const variants: Plan["variants"] = [];
  for (const v of raw.variants) {
    const idx = v.momentIndexes.map((i) => indexMap.get(i)).filter((i): i is number => i !== undefined);
    if (!idx.length) continue;
    variants.push({ title: tidySentence(v.title), momentIndexes: idx, hook: tidySentence(v.hook), why: tidySentence(v.why), sound: songMode === "song" ? v.sound : "original" });
    if (variants.length >= count) break;
  }
  if (!variants.length) return null;
  // Keep only the moments a variant plays, so every moment shown has a clip behind it.
  const used = [...new Set(variants.flatMap((v) => v.momentIndexes))].sort((a, b) => a - b);
  const remap = new Map(used.map((old, i) => [old, i]));
  return { moments: used.map((i) => moments[i]!), variants: variants.map((v) => ({ ...v, momentIndexes: v.momentIndexes.map((i) => remap.get(i)!) })) };
}

/** The pieces a variant plays, trimmed or stretched so the whole is 8–15 s. */
function pieces(plan: Plan, v: Plan["variants"][number], clips: Clip[]): Moment[] {
  const ms = v.momentIndexes.map((i) => ({ ...plan.moments[i]! }));
  const total = ms.reduce((a, m) => a + (m.end - m.start), 0);
  if (total > MAX_TOTAL) {
    const k = MAX_TOTAL / total;
    for (const m of ms) m.end = r2(m.start + (m.end - m.start) * k);
  } else if (total < MIN_TOTAL) {
    let missing = MIN_TOTAL - total;
    for (const m of ms) {
      const clip = clips.find((c) => c.row.id === m.mediaId)!;
      const nextBlack = clip.blacks.find(([bs]) => bs >= m.end)?.[0] ?? clip.analysis.durationSec;
      const add = Math.min(missing / ms.length + 0.01, Math.min(clip.analysis.durationSec, nextBlack - 0.05) - m.end);
      if (add > 0) {
        m.end = r2(m.end + add);
        missing -= add;
      }
    }
    // Still short (the moment ends at the file's end): grow backwards, off black stretches.
    for (const m of ms) {
      if (missing <= 0.05) break;
      const clip = clips.find((c) => c.row.id === m.mediaId)!;
      const prevBlack = [...clip.blacks].reverse().find(([, be]) => be <= m.start)?.[1] ?? 0;
      const add = Math.min(missing + 0.01, m.start - (prevBlack + 0.05));
      if (add > 0) {
        m.start = r2(m.start - add);
        missing -= add;
      }
    }
  }
  return ms;
}

/** Moves a song start onto the beginning of the nearest sung line (within 2.5 s), so the sound doesn't start mid-word. */
function snapToLine(start: number, cues: { start: number; text: string }[] | null): number {
  const sung = (cues ?? []).filter((c) => !/^\W*\[?(muzică|music|aplauze)\]?\W*$/i.test(c.text));
  let best = start;
  let dist = 2.5;
  for (const c of sung) {
    const d = Math.abs(c.start - start);
    if (d < dist) {
      dist = d;
      best = Math.max(0, c.start - 0.15);
    }
  }
  return best;
}

export async function runRefreshV2(job: JobRun, input: RefreshV2Input, steps: { pick: string; render: string }): Promise<RefreshResult> {
  const { artistId } = input;
  const rows = await db.select().from(media).where(and(eq(media.artistId, artistId), inArray(media.id, input.mediaIds)));
  const ordered = input.mediaIds.map((id) => rows.find((r) => r.id === id)).filter((r): r is MediaRow => !!r && r.mime.startsWith("video/"));
  if (!ordered.length) throw new JobFailure("no_clips", "N-am găsit clipurile alese în galerie.");
  const count = clamp(input.count, 1, 3);

  let songRow: MediaRow | null = null;
  if (input.sound?.mode === "song") {
    const [found] = await db.select().from(media).where(and(eq(media.artistId, artistId), eq(media.id, input.sound.mediaId)));
    songRow = found ?? null;
    if (!songRow) throw new JobFailure("no_song", "N-am găsit piesa aleasă în galerie.");
  }
  const songMode = songRow ? "song" : "original";
  const songName = songRow ? (songRow.song ?? songRow.title ?? "piesa ta") : null;

  const work = path.join(tmpdir(), "bck-refresh", job.id);
  await rm(work, { recursive: true, force: true });
  await mkdir(work, { recursive: true });
  try {
    const clips: Clip[] = [];
    const plan = await job.step(steps.pick, async (): Promise<Plan> => {
      let plan: Plan | null = null;
      for (const [i, row] of ordered.entries()) {
        const abs = path.join(uploadRoot(), row.path);
        const [analysis, blacks] = await Promise.all([analyzeVideo(abs), detectBlack(abs)]);
        clips.push({ row, abs, letter: String.fromCharCode(65 + i), analysis, blacks });
      }
      if (isLive("anthropic")) {
        const framePaths: string[] = [];
        const momentClips: MomentClip[] = [];
        for (const c of clips) {
          const dur = c.analysis.durationSec;
          const times = Array.from({ length: FRAMES_PER_CLIP }, (_, k) => r2(Math.min(dur - 0.2, dur * ((k + 0.5) / FRAMES_PER_CLIP))));
          const frames = await extractFramesAt(c.abs, path.join(work, c.letter), times);
          framePaths.push(...frames.map((f) => f.path));
          momentClips.push({
            letter: c.letter,
            title: c.row.title,
            label: c.row.label,
            durationSec: dur,
            card: c.row.videoCard,
            transcript: c.row.transcript?.length ? cuesToText(c.row.transcript) : null,
            energy: energyDigits(c.analysis.loudness),
            sceneCuts: c.analysis.sceneCuts,
            frames,
          });
        }
        try {
          const raw = await pickMoments({ artistId }, { clips: momentClips, framePaths, brief: input.brief, song: songName, songMode, variants: Math.max(2, count) });
          plan = normalize(raw, clips, Math.max(2, count), songMode);
        } catch (err) {
          console.warn(`[refresh] pickMoments failed, using the loudness pick: ${(err as Error).message.slice(0, 200)}`);
        }
      }
      if (!plan) plan = fallbackPlan(clips, Math.max(2, count));
      await job.setLabel(steps.render, `Tai ${plan.variants.length === 1 ? "o variantă" : `${plan.variants.length} variante`}`);
      return plan;
    });
    if (!plan?.variants.length) throw new JobFailure("no_moments", "N-am găsit momente bune în clipurile astea. Încearcă altele.");
    const finalPlan: Plan = plan;

    let songAbs: string | null = null;
    let songLoudness: number[] | null = null;
    if (songRow) {
      songAbs = path.join(uploadRoot(), songRow.path);
      songLoudness = (await analyzeVideo(songAbs)).loudness;
    }

    const variants: RefreshVariant[] = [];
    await job.step(steps.render, async () => {
      for (const v of finalPlan.variants) {
        const ps = pieces(finalPlan, v, clips);
        const parts: string[] = [];
        try {
          for (const m of ps) {
            const clip = clips.find((c) => c.row.id === m.mediaId)!;
            const tmp = path.join(work, `part-${variants.length}-${parts.length}.mp4`);
            await renderVertical(clip.abs, tmp, { start: m.start, end: m.end, cropX: m.centerX });
            parts.push(tmp);
          }
          const total = ps.reduce((a, m) => a + (m.end - m.start), 0);
          // A montage cut only from the song's own video keeps its sound (already the song, in sync).
          const useSong = v.sound === "song" && songRow && songAbs && !ps.every((m) => m.mediaId === songRow!.id);
          const startSec = input.sound?.mode === "song" && input.sound.startSec !== undefined ? input.sound.startSec : snapToLine(findChorus(songLoudness, total), songRow?.transcript ?? null);
          const out = await prepareUpload(artistId, "video/mp4");
          await stitch(parts, out.abs, useSong ? { mode: "song", path: songAbs!, startSec } : { mode: "original" });
          const meta = await probe(out.abs);
          const sources = [...new Set(ps.map((m) => m.mediaId))];
          await db.insert(media).values({
            id: out.id,
            artistId,
            kind: "refresh",
            path: out.rel,
            mime: "video/mp4",
            durationSec: meta.durationSec,
            width: meta.width,
            height: meta.height,
            parentMediaId: sources[0] ?? null,
            title: v.title,
            label: useSong ? `Clip nou · cu «${songName}»` : "Clip nou · sunet original",
            description: v.why,
            sourceItems: sources,
            aiGenerated: false,
          });
          variants.push({
            mediaId: out.id,
            title: v.title,
            why: v.why,
            hook: v.hook,
            momentIndexes: v.momentIndexes,
            durationSec: r2(meta.durationSec ?? total),
            sound: useSong ? { mode: "song", mediaId: songRow!.id, song: songName } : { mode: "original", mediaId: null, song: null },
          });
        } finally {
          for (const p of parts) await unlink(p).catch(() => {});
        }
      }
    });
    if (!variants.length) throw new JobFailure("render_failed", "N-am putut tăia variantele. Încearcă din nou.");

    if (input.plannedPostId) {
      await db
        .update(plannedPosts)
        .set({ suggestedRefreshMediaId: variants[0]!.mediaId })
        .where(and(eq(plannedPosts.id, input.plannedPostId), eq(plannedPosts.artistId, artistId)));
    }
    return {
      mediaIds: variants.map((v) => v.mediaId),
      moments: finalPlan.moments.map(({ mediaId, start, end, reason }) => ({ mediaId, start, end, reason })),
      variants,
    };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

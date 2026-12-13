import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { isLive } from "../config";
import type { EditSuggestion, EditSuggestRequest } from "../contracts";
import { suggestEdit } from "../agents/suggestEdit";
import { cuesToText } from "../integrations/scrapecreators";
import { energyDigits } from "../pipelines/refreshV2";
import { analyzeVideo, avoidBlack, detectBlack, extractFramesAt, scoreWindows, selectSegments } from "../video";
import { getPlannedPostRow } from "./artist";
import { badRequest } from "./errors";
import { getMediaRow, uploadRoot } from "./media";

const FRAMES = 6;
const cache = new Map<string, { at: number; value: EditSuggestion }>();
const CACHE_MS = 30 * 60_000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r2 = (v: number) => Math.round(v * 100) / 100;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The first sentence of the idea, short enough for on-screen text. */
function ideaHook(title: string, script: string): string {
  const first = (script.split(/(?<=[.!?])\s|\n/)[0] ?? "").trim();
  const pick = first && first.length <= 40 ? first : title;
  return pick.length > 40 ? `${pick.slice(0, 39).trimEnd()}…` : pick;
}

/** Editor presets for one gallery video: trim (8–15 s), 9:16 center on her, text from the idea's hook. */
export async function suggestEditFor(artistId: string, body: EditSuggestRequest): Promise<EditSuggestion> {
  const key = `${artistId}:${body.mediaId}:${body.plannedPostId ?? ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  const row = await getMediaRow(artistId, body.mediaId);
  if (!row.mime.startsWith("video/")) throw badRequest("not_video", "Editorul lucrează doar cu video-uri.");
  const post = body.plannedPostId ? await getPlannedPostRow(artistId, body.plannedPostId) : null;
  const abs = path.join(uploadRoot(), row.path);
  const [analysis, blacks] = await Promise.all([analyzeVideo(abs), detectBlack(abs)]);
  const dur = analysis.durationSec;
  const vertical = (row.height ?? 0) >= (row.width ?? 1);

  const [seg] = selectSegments(dur, scoreWindows(analysis), analysis.sceneCuts, { min: 8, max: 15, count: 1 });
  const rulesTrim = avoidBlack(seg ?? { start: 0, end: Math.min(dur, 12) }, blacks);
  const hook = post ? ideaHook(post.title, post.script) : (row.videoCard?.onScreenText && row.videoCard.onScreenText.length <= 40 ? row.videoCard.onScreenText : "");
  let value: EditSuggestion = {
    mediaId: row.id,
    trim: { start: r2(rulesTrim.start), end: r2(rulesTrim.end) },
    crop: { x: 0.5 },
    text: { value: hook, position: "top", preset: hook.split(/\s+/).length <= 4 ? "bold" : "clean" },
    reasons: {
      trim: `${mmss(rulesTrim.start)}–${mmss(rulesTrim.end)}: cel mai mult sunet și mișcare din clip`,
      crop: vertical ? "Video-ul e deja vertical." : "Centrat pe mijlocul cadrului.",
      text: post ? "Hook-ul ideii din plan." : "Fără idee din plan: pune textul tău.",
    },
    source: "rules",
  };

  if (isLive("anthropic")) {
    const dir = path.join(tmpdir(), "bck-suggest", `${row.id}-${Date.now()}`);
    await mkdir(dir, { recursive: true });
    try {
      const times = Array.from({ length: FRAMES }, (_, k) => r2(Math.min(dur - 0.2, dur * ((k + 0.5) / FRAMES))));
      const frames = await extractFramesAt(abs, dir, times);
      const ai = await suggestEdit(
        { artistId },
        {
          title: row.title,
          durationSec: dur,
          vertical,
          card: row.videoCard,
          transcript: row.transcript?.length ? cuesToText(row.transcript) : null,
          energy: energyDigits(analysis.loudness),
          frames,
          idea: post ? { title: post.title, script: post.script || null, hook } : null,
        },
      );
      let start = clamp(ai.trimStart, 0, Math.max(0, dur - 1.5));
      let end = clamp(ai.trimEnd, start + 1.5, dur);
      if (end - start > 15) end = start + 15;
      if (end - start < 8) end = Math.min(dur, start + 8);
      ({ start, end } = avoidBlack({ start, end }, blacks));
      const text = ai.text.trim().slice(0, 60);
      value = {
        mediaId: row.id,
        trim: { start: r2(start), end: r2(end) },
        crop: { x: vertical ? 0.5 : r2(clamp(ai.centerX, 0, 1)) },
        text: { value: text, position: ai.position, preset: ai.preset },
        reasons: { trim: ai.trimReason.trim(), crop: ai.cropReason.trim(), text: ai.textReason.trim() },
        source: "ai",
      };
    } catch (err) {
      console.warn(`[edit.suggest] ${row.id}: ${(err as Error).message.slice(0, 200)}`);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
  cache.set(key, { at: Date.now(), value });
  return value;
}

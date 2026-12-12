/**
 * drawtext overlays. The artist's text never goes into the filter string: each
 * line is written to a temp file and passed with `textfile=` plus
 * `expansion=none` (so `%{...}` sequences are not expanded). Only paths and
 * font names we control are escaped into the filtergraph.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { FontRef } from "./capabilities";
import type { TextOverlay } from "./types";

/**
 * Escapes a value for a filter option inside a filtergraph (two levels, per the
 * ffmpeg "Notes on filtergraph escaping"): first the option level (`\ ' :`),
 * then the graph level (`\ ' [ ] , ;`). Use it unquoted: `fontfile=${escapeFilterValue(p)}`.
 */
export function escapeFilterValue(value: string): string {
  const level1 = value.replace(/[\\':]/g, (c) => `\\${c}`);
  return level1.replace(/[\\'[\],;]/g, (c) => `\\${c}`);
}

/** Removes control chars and emoji (DejaVu has no emoji glyphs; they render as boxes). */
export function sanitizeText(value: string, maxLen = 220): string {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/[^\P{Cc}\n]/gu, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, maxLen);
}

/** Greedy word wrap; honours explicit newlines and hard-breaks words longer than a line. */
export function wrapText(value: string, maxChars: number, maxLines: number): string[] {
  const lines: string[] = [];
  for (const para of value.split("\n")) {
    let cur = "";
    for (let word of para.split(" ").filter(Boolean)) {
      while (word.length > maxChars) {
        if (cur) {
          lines.push(cur);
          cur = "";
        }
        lines.push(word.slice(0, maxChars));
        word = word.slice(maxChars);
      }
      if (!cur) cur = word;
      else if (cur.length + 1 + word.length <= maxChars) cur += ` ${word}`;
      else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur) lines.push(cur);
  }
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    const last = kept[maxLines - 1] ?? "";
    kept[maxLines - 1] = `${last.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
    return kept;
  }
  return lines;
}

export type TextStyle = {
  font: "regular" | "bold";
  /** Font size in px for a 1080 px wide frame; scaled for other widths. */
  size: number;
  color: string;
  maxChars: number;
  maxLines: number;
  box?: { color: string; border: number };
  shadow?: { color: string; x: number; y: number };
  /** Distance from the bottom edge for position=bottom, in px at 1080 wide. */
  bottomMargin: number;
  topMargin: number;
};

/** The 3 editor presets (plan/07: clean / bold / subtitle). Margins keep text out of the TikTok/Reels UI. */
export const TEXT_PRESETS: Record<TextOverlay["preset"], TextStyle> = {
  clean: {
    font: "regular",
    size: 64,
    color: "white",
    maxChars: 24,
    maxLines: 5,
    shadow: { color: "black@0.55", x: 0, y: 3 },
    topMargin: 260,
    bottomMargin: 420,
  },
  bold: {
    font: "bold",
    size: 92,
    color: "white",
    maxChars: 16,
    maxLines: 4,
    box: { color: "black@0.85", border: 22 },
    topMargin: 260,
    bottomMargin: 420,
  },
  subtitle: {
    font: "regular",
    size: 50,
    color: "white",
    maxChars: 32,
    maxLines: 3,
    box: { color: "black@0.55", border: 14 },
    topMargin: 260,
    bottomMargin: 330,
  },
};

function fontOption(font: FontRef): string {
  return font.kind === "file" ? `fontfile=${escapeFilterValue(font.path)}` : `font=${escapeFilterValue(font.pattern)}`;
}

/**
 * Builds one drawtext filter per line (centred individually, which works on
 * every ffmpeg version, unlike `text_align` which needs 6.1+). Writes the
 * line files into `tmpDir`. Returns [] when there is nothing to draw.
 */
export async function buildDrawtextFilters(args: {
  value: string;
  position: TextOverlay["position"];
  style: TextStyle;
  fonts: { regular: FontRef; bold: FontRef };
  frame: { width: number; height: number };
  tmpDir: string;
  prefix?: string;
}): Promise<string[]> {
  const { style, frame } = args;
  const lines = wrapText(sanitizeText(args.value), style.maxChars, style.maxLines);
  if (lines.length === 0) return [];

  const k = frame.width / 1080;
  const size = Math.round(style.size * k);
  const border = style.box ? Math.round(style.box.border * k) : 0;
  const lineHeight = Math.round(size * 1.25) + 2 * border;
  const blockHeight = lines.length * lineHeight - 2 * border;

  let top: number;
  if (args.position === "top") top = Math.round(style.topMargin * k);
  else if (args.position === "center") top = Math.round((frame.height - blockHeight) / 2);
  else top = Math.round(frame.height - style.bottomMargin * k - blockHeight);
  top = Math.max(border, Math.min(top, frame.height - blockHeight - border));

  const font = args.fonts[style.font];
  const filters: string[] = [];
  for (const [i, line] of lines.entries()) {
    const file = path.join(args.tmpDir, `${args.prefix ?? "text"}-${i}.txt`);
    await writeFile(file, line, "utf8");
    const opts = [
      fontOption(font),
      `textfile=${escapeFilterValue(file)}`,
      "expansion=none",
      `fontsize=${size}`,
      `fontcolor=${style.color}`,
      "x=(w-text_w)/2",
      `y=${top + i * lineHeight}`,
    ];
    if (style.box) opts.push("box=1", `boxcolor=${style.box.color}`, `boxborderw=${border}`);
    if (style.shadow) opts.push(`shadowcolor=${style.shadow.color}`, `shadowx=${Math.round(style.shadow.x * k)}`, `shadowy=${Math.max(1, Math.round(style.shadow.y * k))}`);
    filters.push(`drawtext=${opts.join(":")}`);
  }
  return filters;
}

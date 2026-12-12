/**
 * What the local ffmpeg build can do, detected once per process.
 * Homebrew's default ffmpeg has no drawtext (no freetype); Debian's apt ffmpeg has it.
 */
import { access } from "node:fs/promises";
import { FFMPEG, run } from "./run";

export type FontRef = { kind: "file"; path: string } | { kind: "fontconfig"; pattern: string };
export type Capabilities = {
  drawtext: boolean;
  fontconfig: boolean;
  /** Regular and bold fonts to use with drawtext, or null when text must be skipped. */
  fonts: { regular: FontRef; bold: FontRef } | null;
};

/** Known font files; fontfile= works even when ffmpeg was built without fontconfig. */
const FONT_FILES: Array<{ regular: string; bold: string }> = [
  // Debian/Ubuntu `fonts-dejavu-core`
  { regular: "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", bold: "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" },
  // Alpine `ttf-dejavu`, Fedora `dejavu-sans-fonts`
  { regular: "/usr/share/fonts/dejavu/DejaVuSans.ttf", bold: "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf" },
  { regular: "/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf", bold: "/usr/share/fonts/dejavu-sans-fonts/DejaVuSans-Bold.ttf" },
  // macOS dev machines
  { regular: "/System/Library/Fonts/Supplemental/Arial.ttf", bold: "/System/Library/Fonts/Supplemental/Arial Bold.ttf" },
];

const exists = (p: string) => access(p).then(
  () => true,
  () => false,
);

let cached: Promise<Capabilities> | null = null;
let warned = false;

async function detect(): Promise<Capabilities> {
  const [filters, buildconf] = await Promise.all([
    run(FFMPEG, ["-hide_banner", "-filters"], { timeoutMs: 15_000 }).then((r) => r.stdout, () => ""),
    run(FFMPEG, ["-hide_banner", "-buildconf"], { timeoutMs: 15_000 }).then((r) => r.stdout, () => ""),
  ]);
  const drawtext = /^\s*\S+\s+drawtext\s/m.test(filters);
  const fontconfig = buildconf.includes("--enable-libfontconfig");

  let fonts: Capabilities["fonts"] = null;
  if (drawtext) {
    const envRegular = process.env.VIDEO_FONT_FILE;
    const envBold = process.env.VIDEO_FONT_BOLD_FILE;
    if (envRegular && (await exists(envRegular))) {
      const bold = envBold && (await exists(envBold)) ? envBold : envRegular;
      fonts = { regular: { kind: "file", path: envRegular }, bold: { kind: "file", path: bold } };
    }
    for (const f of fonts ? [] : FONT_FILES) {
      if ((await exists(f.regular)) && (await exists(f.bold))) {
        fonts = { regular: { kind: "file", path: f.regular }, bold: { kind: "file", path: f.bold } };
        break;
      }
    }
    if (!fonts && fontconfig) {
      fonts = { regular: { kind: "fontconfig", pattern: "DejaVu Sans" }, bold: { kind: "fontconfig", pattern: "DejaVu Sans:style=Bold" } };
    }
  }
  return { drawtext, fontconfig, fonts };
}

export function capabilities(): Promise<Capabilities> {
  cached ??= detect();
  return cached;
}

/** True when text can be drawn; logs one warning per process otherwise. */
export async function canDrawText(): Promise<Capabilities["fonts"]> {
  const caps = await capabilities();
  if (caps.fonts) return caps.fonts;
  if (!warned) {
    warned = true;
    console.warn(
      caps.drawtext
        ? "[video] drawtext is available but no font was found (install fonts-dejavu-core); text overlays are skipped."
        : "[video] this ffmpeg build has no drawtext filter (needs freetype); text overlays are skipped.",
    );
  }
  return null;
}

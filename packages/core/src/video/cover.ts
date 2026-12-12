/**
 * Free demo album cover (used when no image-generation key is set): a seeded
 * gradient with soft glows, vignette and grain, painted in Node as a PPM, then
 * encoded (and titled with drawtext when available) by ffmpeg. Same seed +
 * mood + title → same image.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { canDrawText } from "./capabilities";
import { withTempDir, writeOutput } from "./files";
import { FFMPEG, FFMPEG_BASE, run, VideoError } from "./run";
import { buildDrawtextFilters, type TextStyle } from "./text";

export const COVER_SIZE = 1024;

type Rgb = [number, number, number];
type Palette = { name: string; keywords: string[]; variants: string[][]; text: string; shadow: string };

const PALETTES: Palette[] = [
  {
    name: "dark",
    keywords: ["dark", "night", "moody", "sad", "goth", "trap", "drill", "black", "melanchol", "noir", "heavy", "grief"],
    variants: [
      ["#07070c", "#24123a", "#6b2fa0"],
      ["#050608", "#1b2330", "#8a1c2b"],
      ["#0a0a0a", "#2b2b2b", "#c0392b"],
    ],
    text: "white",
    shadow: "black@0.7",
  },
  {
    name: "neon",
    keywords: ["neon", "electr", "club", "cyber", "synth", "rave", "futur", "party", "dance", "pop", "glitch"],
    variants: [
      ["#12002b", "#ff00a8", "#00e5ff"],
      ["#06001a", "#7a00ff", "#ff3cac"],
      ["#001018", "#00ffa3", "#5b00ff"],
    ],
    text: "white",
    shadow: "black@0.6",
  },
  {
    name: "warm",
    keywords: ["warm", "sunset", "summer", "love", "romant", "golden", "retro", "soul", "happy", "sun", "fire", "latin"],
    variants: [
      ["#3a0d2e", "#ff7e5f", "#feb47b"],
      ["#2d1406", "#c94b4b", "#ffcc70"],
      ["#4a1020", "#f7797d", "#fbd786"],
    ],
    text: "white",
    shadow: "black@0.55",
  },
  {
    name: "nature",
    keywords: ["nature", "folk", "forest", "acoustic", "earth", "green", "calm", "organic", "rural", "village", "mountain", "roots"],
    variants: [
      ["#132a1f", "#4f7942", "#dad7cd"],
      ["#1d2b1a", "#8a9a5b", "#e9d8a6"],
      ["#0f2a2a", "#3f7f6b", "#c9b37e"],
    ],
    text: "white",
    shadow: "black@0.6",
  },
  {
    name: "cold",
    keywords: ["cold", "ocean", "blue", "winter", "chill", "ambient", "rain", "sea", "ice", "lonely"],
    variants: [
      ["#0f2027", "#2c5364", "#7fb3d5"],
      ["#050a1f", "#1f3b73", "#9ad0ec"],
      ["#101820", "#3a6073", "#d4e4ef"],
    ],
    text: "white",
    shadow: "black@0.6",
  },
  {
    name: "pastel",
    keywords: ["pastel", "soft", "sweet", "bedroom", "lofi", "lo-fi", "indie", "dream", "cute", "spring"],
    variants: [
      ["#ffd1dc", "#c3b1e1", "#a8e6cf"],
      ["#fbe7c6", "#b4f8c8", "#a0e7e5"],
      ["#e0c3fc", "#8ec5fc", "#ffdde1"],
    ],
    text: "#1c1b22",
    shadow: "white@0.5",
  },
];

/** mulberry32: tiny deterministic PRNG. */
function prng(seed: number): () => number {
  let a = (Math.floor(Math.abs(seed)) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (h: string): Rgb => {
  const v = Number.parseInt(h.replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Palette by mood words (most keyword hits wins); no hit → seeded pick. */
export function pickPalette(mood: string[], rand: () => number): Palette {
  const words = mood.map((m) => m.toLowerCase());
  let best: Palette | null = null;
  let bestHits = 0;
  for (const p of PALETTES) {
    const hits = words.reduce((n, w) => n + p.keywords.filter((k) => w.includes(k)).length, 0);
    if (hits > bestHits) {
      best = p;
      bestHits = hits;
    }
  }
  const r = rand();
  return best ?? PALETTES[Math.floor(r * PALETTES.length)] ?? (PALETTES[0] as Palette);
}

/** Paints the background as a binary PPM (P6). */
export function paintCover(seed: number, mood: string[], size = COVER_SIZE): { ppm: Buffer; palette: Palette } {
  const rand = prng(seed);
  const palette = pickPalette(mood, rand);
  const variant = palette.variants[Math.floor(rand() * palette.variants.length)] ?? palette.variants[0] ?? ["#000000", "#333333", "#666666"];
  const stops = variant.map(hex);
  const [c0, c1, c2] = [stops[0] ?? [0, 0, 0], stops[1] ?? [80, 80, 80], stops[2] ?? [160, 160, 160]] as [Rgb, Rgb, Rgb];

  const angle = rand() * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const glows = Array.from({ length: 2 + Math.floor(rand() * 2) }, () => ({
    x: (0.15 + rand() * 0.7) * size,
    y: (0.15 + rand() * 0.7) * size,
    r: (0.25 + rand() * 0.3) * size,
    color: rand() < 0.5 ? c1 : c2,
    k: 0.25 + rand() * 0.25,
  }));
  const vignette = 0.35 + rand() * 0.2;

  const header = Buffer.from(`P6\n${size} ${size}\n255\n`, "ascii");
  const px = Buffer.alloc(size * size * 3);
  const half = size / 2;
  const maxR = Math.SQRT2 * half;
  let o = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - half;
      const dy = y - half;
      const u = Math.min(1, Math.max(0, (dx * cos + dy * sin) / (size * 0.72) + 0.5));
      let col = u < 0.5 ? mix(c0, c1, smooth(u * 2)) : mix(c1, c2, smooth((u - 0.5) * 2));
      for (const g of glows) {
        const d = Math.hypot(x - g.x, y - g.y) / g.r;
        if (d < 1) col = mix(col, g.color, g.k * (1 - d) * (1 - d));
      }
      const v = 1 - vignette * (Math.hypot(dx, dy) / maxR) ** 2.2;
      const grain = (rand() - 0.5) * 10;
      px[o++] = Math.max(0, Math.min(255, Math.round(col[0] * v + grain)));
      px[o++] = Math.max(0, Math.min(255, Math.round(col[1] * v + grain)));
      px[o++] = Math.max(0, Math.min(255, Math.round(col[2] * v + grain)));
    }
  }
  return { ppm: Buffer.concat([header, px]), palette };
}

function coverTextStyle(title: string, palette: Palette): TextStyle {
  const len = title.trim().length;
  const [size, maxChars] = len <= 10 ? [120, 12] : len <= 20 ? [92, 16] : [70, 22];
  return { font: "bold", size, color: palette.text, maxChars, maxLines: 3, shadow: { color: palette.shadow, x: 0, y: 4 }, topMargin: 120, bottomMargin: 120 };
}

/** 1024x1024 PNG or JPG (by extension) with the title centred. */
export async function renderDemoCover(output: string, opts: { title: string; seed: number; mood: string[] }): Promise<void> {
  const ext = path.extname(output).toLowerCase();
  const codec = ext === ".png" ? ["-c:v", "png", "-pix_fmt", "rgb24"] : ext === ".jpg" || ext === ".jpeg" ? ["-c:v", "mjpeg", "-q:v", "2", "-pix_fmt", "yuvj444p"] : null;
  if (!codec) throw new VideoError("invalid_input", "Copertele se pot salva ca PNG sau JPG.", { command: `unsupported cover extension: ${ext}` });

  await withTempDir(async (tmp) => {
    const { ppm, palette } = paintCover(opts.seed, opts.mood ?? []);
    const base = path.join(tmp, "base.ppm");
    await writeFile(base, ppm);

    const filters: string[] = [];
    const fonts = opts.title?.trim() ? await canDrawText() : null;
    if (fonts) {
      filters.push(
        ...(await buildDrawtextFilters({
          value: opts.title,
          position: "center",
          style: coverTextStyle(opts.title, palette),
          fonts,
          frame: { width: COVER_SIZE, height: COVER_SIZE },
          tmpDir: tmp,
          prefix: "title",
        })),
      );
    }

    await writeOutput(output, [], async (tmpOut) => {
      await run(
        FFMPEG,
        [
          ...FFMPEG_BASE,
          "-loglevel", "error",
          "-i", base,
          ...(filters.length ? ["-vf", filters.join(",")] : []),
          "-frames:v", "1",
          "-map_metadata", "-1",
          ...codec,
          "-f", "image2",
          "-update", "1",
          tmpOut,
        ],
        { timeoutMs: 60_000 },
      );
    });
  });
}

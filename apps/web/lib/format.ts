import type { Metric, Source } from "@bckstage/core/contracts";

/** 12400 → "12.4K", 1250000 → "1.3M", 950 → "950". */
export function compact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(n / 1_000)}K`;
  if (abs >= 1_000) return `${trim(n / 1_000)}K`;
  return Math.round(n).toLocaleString("ro-RO");
}
const trim = (x: number) => (Math.round(x * 10) / 10).toString();

/** Full number with Romanian thousands separators: 41300 → "41.300". */
export const full = (n: number) => Math.round(n).toLocaleString("ro-RO");

/** 0.18 → "+18%", -0.032 → "−3,2%". */
export function deltaPct(d: number | null | undefined): string | null {
  if (d === null || d === undefined) return null;
  const pct = Math.abs(d * 100);
  const s = pct >= 10 ? Math.round(pct).toString() : (Math.round(pct * 10) / 10).toString().replace(".", ",");
  return `${d >= 0 ? "+" : "−"}${s}%`;
}

const SOURCE_LABEL: Record<Source, string> = {
  tiktok_scrape: "TikTok",
  instagram_scrape: "Instagram",
  instagram_api: "Instagram",
  youtube_api: "YouTube",
  spotify_scrape: "Spotify",
  chartmetric: "Chartmetric",
  posting_provider: "Conturile tale conectate",
  screenshot: "Captura ta de ecran",
  manual: "Introdus de tine",
  demo: "Simulat",
};
export const sourceLabel = (s: Source) => SOURCE_LABEL[s];

/** "Simulat, actualizat azi la 06:00" / "TikTok, actualizat 3 dec.". */
export function sourceLine(m: Pick<Metric, "source" | "capturedAt">): string {
  const d = new Date(m.capturedAt);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });
  const when = sameDay ? `azi la ${time}` : d.toLocaleDateString("ro-RO", { day: "numeric", month: "short" });
  return `${sourceLabel(m.source)}, actualizat ${when}`;
}

const DAY = 86_400_000;
const toDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);

/** "Azi", "Mâine", "Ieri", "în 3 zile", "sâm. 20 dec.". */
export function relativeDay(iso: string): string {
  const d = toDate(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(d) - start(new Date())) / DAY);
  if (diff === 0) return "Azi";
  if (diff === 1) return "Mâine";
  if (diff === -1) return "Ieri";
  if (diff > 1 && diff < 7) return `în ${diff} zile`;
  return `${d.toLocaleDateString("ro-RO", { weekday: "short" })} ${d.toLocaleDateString("ro-RO", { day: "numeric", month: "short" })}`;
}

/** "Sâmbătă, 12 decembrie" (always stands alone, so it starts with a capital). */
export function longDate(iso?: string): string {
  const s = (iso ? toDate(iso) : new Date()).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "12 dec.". */
export const shortDate = (iso: string) => toDate(iso).toLocaleDateString("ro-RO", { day: "numeric", month: "short" });

export const PLATFORM_LABEL: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  spotify: "Spotify",
  facebook: "Facebook",
};
export const platforms = (list: readonly string[]) => list.map((p) => PLATFORM_LABEL[p] ?? p).join(", ");

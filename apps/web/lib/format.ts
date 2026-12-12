import type { Metric, Source } from "@bckstage/core/contracts";

/** 12400 → "12.4K", 1250000 → "1.3M", 950 → "950". */
export function compact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(n / 1_000)}K`;
  if (abs >= 1_000) return `${trim(n / 1_000)}K`;
  return Math.round(n).toLocaleString("en-US");
}
const trim = (x: number) => (Math.round(x * 10) / 10).toString();

/** Full number with thousands separators: 41300 → "41,300". */
export const full = (n: number) => Math.round(n).toLocaleString("en-US");

/** 0.18 → "+18%", -0.032 → "−3.2%". */
export function deltaPct(d: number | null | undefined): string | null {
  if (d === null || d === undefined) return null;
  const pct = Math.abs(d * 100);
  const s = pct >= 10 ? Math.round(pct).toString() : (Math.round(pct * 10) / 10).toString();
  return `${d >= 0 ? "+" : "−"}${s}%`;
}

const SOURCE_LABEL: Record<Source, string> = {
  tiktok_scrape: "TikTok",
  instagram_scrape: "Instagram",
  instagram_api: "Instagram",
  youtube_api: "YouTube",
  spotify_scrape: "Spotify",
  chartmetric: "Chartmetric",
  posting_provider: "Your connected accounts",
  screenshot: "Your screenshot",
  manual: "Entered by you",
  demo: "Simulated",
};
export const sourceLabel = (s: Source) => SOURCE_LABEL[s];

/** "Simulated, updated today at 06:00" / "TikTok, updated 3 Dec". */
export function sourceLine(m: Pick<Metric, "source" | "capturedAt">): string {
  const d = new Date(m.capturedAt);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const when = sameDay ? `today at ${time}` : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${sourceLabel(m.source)}, updated ${when}`;
}

const DAY = 86_400_000;
const toDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);

/** "Today", "Tomorrow", "Yesterday", "in 3 days", "Sat 20 Dec". */
export function relativeDay(iso: string): string {
  const d = toDate(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(d) - start(new Date())) / DAY);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return `in ${diff} days`;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** "Saturday, 12 December". */
export const longDate = (iso?: string) =>
  (iso ? toDate(iso) : new Date()).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** "12 Dec". */
export const shortDate = (iso: string) => toDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export const PLATFORM_LABEL: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  spotify: "Spotify",
  facebook: "Facebook",
};
export const platforms = (list: readonly string[]) => list.map((p) => PLATFORM_LABEL[p] ?? p).join(", ");

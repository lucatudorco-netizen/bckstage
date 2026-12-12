/**
 * DataRef ids the agents may cite, and the code that drops anything else.
 * Every ref an agent returns is checked against what was in its input; unknown
 * ids are dropped and known ids get their canonical label back (so a label
 * can't carry a number the model made up).
 *
 * Id conventions (same as fixtures/build.ts):
 *  - post:    the post id
 *  - metric:  "<artistId>:format:<format>"           (per-format stats)
 *             "<artistId>:<platform>:<metric>[:<subject>]" and the short
 *             "<artistId>:<metric>[:<subject>]"       (metric snapshots)
 *  - release / trend / answer: ids given in the input
 */
import { humanizeIsoDates } from "../rules/humanQuestions";
import { Source, type DataRef, type IdeaPool, type PersonaSheet } from "../contracts";
import type { ArtistStats, CalendarContext, TrendInput } from "./types";

const fmt = (n: number) => n.toLocaleString("ro-RO");
/** "2,1×" (Romanian decimal comma). */
export const times = (v: number) => `${v.toFixed(1).replace(".", ",")}×`;
/** "de 2,1 ori mai multe vizualizări ca de obicei" — a multiple vs the artist's median, in plain Romanian. */
export const vsUsual = (v: number) =>
  v >= 1.05 ? `de ${v.toFixed(1).replace(".", ",")} ori mai multe vizualizări ca de obicei` : v <= 0.95 ? `mai puține vizualizări ca de obicei (${times(v)})` : "cam cât de obicei";

export const formatRefId = (artistId: string, format: string) => `${artistId}:format:${format}`;
export const metricRefId = (artistId: string, metric: string, subject?: string | null, platform?: string) =>
  [artistId, platform, metric, subject].filter(Boolean).join(":");

/** Romanian name of a format key ("studio_snippet" → "Fragmente din studio"), shown to the artist. */
export const FORMAT_NAMES: Record<string, string> = {
  music_video: "Videoclipuri",
  release_promo: "Anunțuri de lansare",
  studio_snippet: "Fragmente din studio",
  live_crew: "Clipuri live cu crew-ul",
  concert: "Clipuri de la concert",
  acoustic: "Variante acustice",
  lyric: "Versuri pe ecran",
  lyrics: "Fragmente din versuri",
  bts: "Din culise",
  song_story: "Povestea pieselor",
  fan_talk: "Vorbit cu fanii",
  dark_visual: "Vizualuri întunecate",
  photo: "Poze",
  dance: "Dans",
  dance_challenge: "Provocări de dans",
  skit: "Scenete",
  fit_check: "Fit check-uri",
  lip_sync: "Lip-sync",
  trend_sound: "Sunete trend",
  other: "Altele",
  night_drive: "Condus noaptea",
  guitar_outdoors: "Chitară în natură",
  road_nature: "Drum și natură",
  tiktok_try: "Încercări scurte pe TikTok",
  performance: "Clipuri de pe scenă",
  bedroom_cover: "Cover-uri acasă",
  rehearsal: "Repetiții",
  dj_set_clip: "Clipuri din DJ set",
  live_session: "Sesiuni live",
  grwm: "Get ready with me",
  pov: "POV",
  qa: "Întrebări și răspunsuri",
};
export const formatName = (format: string) => {
  const known = FORMAT_NAMES[format.toLowerCase()];
  if (known) return known;
  const s = format.replace(/[_-]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function postLabel(p: ArtistStats["posts"][number]): string {
  const views = p.views != null ? `${fmt(p.views)} vizualizări` : "vizualizări necunoscute";
  const mult = p.multiple != null ? ` (${times(p.multiple)} față de o postare obișnuită)` : "";
  return `${formatName(p.format ?? "postare")} pe ${platformLabel(p.platform)}: ${views}${mult}`;
}

export function formatLabel(f: ArtistStats["formats"][number]): string {
  return `${formatName(f.format)}: ${vsUsual(f.medianMultiple)} (${f.posts} postări)`;
}

export function metricLabel(m: ArtistStats["metrics"][number]): string {
  const delta = m.delta7d != null ? `, ${m.delta7d >= 0 ? "+" : "−"}${Math.abs(m.delta7d * 100).toFixed(0)}% în 7 zile` : "";
  return `${metricName(m.metric)} ${platformLabel(m.platform)}${m.subject ? ` (${m.subject})` : ""}: ${fmt(m.value)}${delta}`;
}

const PLATFORM_LABEL: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", spotify: "Spotify", facebook: "Facebook" };
export const platformLabel = (p: string) => PLATFORM_LABEL[p] ?? p;

const METRIC_NAMES: Record<string, string> = {
  followers: "Urmăritori",
  subscribers: "Abonați",
  monthly_listeners: "Ascultători lunari",
  views_7d: "Vizualizări în 7 zile",
  streams: "Stream-uri",
  song_streams: "Stream-uri",
};
const metricName = (metric: string) => METRIC_NAMES[metric] ?? metric.replace(/_/g, " ");

export class RefIndex {
  private refs = new Map<string, DataRef>();

  add(ref: DataRef | null | undefined): this {
    // Labels are read by people: dates as "Thu 31 Dec", never ISO.
    if (ref && ref.id && !this.refs.has(ref.id)) this.refs.set(ref.id, { ...ref, label: humanizeIsoDates(ref.label) });
    return this;
  }
  addAll(refs: Iterable<DataRef> | null | undefined): this {
    for (const r of refs ?? []) this.add(r);
    return this;
  }
  has(id: string): boolean {
    return this.refs.has(id);
  }
  get(id: string): DataRef | undefined {
    return this.refs.get(id);
  }
  get size(): number {
    return this.refs.size;
  }
  all(): DataRef[] {
    return [...this.refs.values()];
  }

  addStats(stats: ArtistStats): this {
    const aid = stats.artist.id;
    // Every ref carries the source and date of the numbers in its label (non-negotiable 2).
    const stamp = (raw?: string, capturedAt?: string) => {
      const source = Source.safeParse(raw);
      return { ...(source.success ? { source: source.data } : {}), ...(capturedAt ? { capturedAt } : {}) };
    };
    for (const p of stats.posts) this.add({ type: "post", id: p.id, label: postLabel(p), ...stamp(p.source, p.capturedAt) });
    for (const f of stats.formats) {
      const of = stats.posts.filter((p) => p.format === f.format);
      const latest = of.map((p) => p.capturedAt).filter((d): d is string => !!d).sort().at(-1);
      this.add({ type: "metric", id: formatRefId(aid, f.format), label: formatLabel(f), ...stamp(of[0]?.source, latest) });
    }
    for (const m of stats.metrics) {
      const label = metricLabel(m);
      this.add({ type: "metric", id: metricRefId(aid, m.metric, m.subject, m.platform), label, ...stamp(m.source, m.capturedAt) });
      this.add({ type: "metric", id: metricRefId(aid, m.metric, m.subject), label, ...stamp(m.source, m.capturedAt) });
    }
    return this;
  }
  addPersona(persona: Pick<PersonaSheet, "contentPillars" | "bestTimes"> | null | undefined): this {
    if (!persona) return this;
    for (const p of persona.contentPillars) this.addAll(p.evidence);
    for (const b of persona.bestTimes) this.addAll(b.evidence);
    return this;
  }
  addIdeas(ideas: IdeaPool | null | undefined): this {
    for (const i of ideas?.ideas ?? []) this.addAll(i.evidence);
    return this;
  }
  addTrends(trends: TrendInput[] | null | undefined): this {
    for (const t of trends ?? []) {
      const growth = t.growth != null ? `, +${(t.growth * 100).toFixed(0)}% săptămâna asta` : "";
      const kind = t.kind === "sound" ? "sunet" : t.kind === "breakout_artist" ? "artist în creștere" : t.kind;
      this.add({ type: "trend", id: t.id, label: `${kind} ${platformLabel(t.platform)}: ${t.name}${growth}` });
    }
    return this;
  }
  addAnswers(answers: Record<string, string> | null | undefined): this {
    for (const [k, v] of Object.entries(answers ?? {})) this.add({ type: "answer", id: k, label: `${k}: ${v}` });
    return this;
  }
  addCalendar(calendar: CalendarContext | null | undefined): this {
    for (const f of calendar?.fixed ?? []) this.add(f.ref);
    return this;
  }

  /** Keeps only refs whose id is known, once each, with the known label. */
  clean(refs: DataRef[] | null | undefined): DataRef[] {
    const seen = new Set<string>();
    const out: DataRef[] = [];
    for (const r of refs ?? []) {
      const known = this.refs.get(r.id);
      if (!known || seen.has(r.id)) continue;
      seen.add(r.id);
      out.push(known);
    }
    return out;
  }
}

/** Every ref an input exposes, for one agent call. */
export function refIndexFor(src: {
  stats?: ArtistStats | null;
  persona?: Pick<PersonaSheet, "contentPillars" | "bestTimes"> | null;
  ideas?: IdeaPool | null;
  trends?: TrendInput[] | null;
  answers?: Record<string, string> | null;
  calendar?: CalendarContext | null;
  refs?: DataRef[] | null;
}): RefIndex {
  // Stats first: their labels are computed in code and win over any other label.
  return new RefIndex()
    .addStats(src.stats ?? emptyStats())
    .addAll(src.refs)
    .addCalendar(src.calendar)
    .addTrends(src.trends)
    .addAnswers(src.answers)
    .addPersona(src.persona)
    .addIdeas(src.ideas);
}

function emptyStats(): ArtistStats {
  return {
    artist: { id: "", name: "", genre: "", city: null, isDemo: false, demoKey: null },
    posts: [],
    formats: [],
    postsPerWeek: 0,
    bestSlots: [],
    metrics: [],
    missing: [],
  };
}

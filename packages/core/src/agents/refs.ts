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

const fmt = (n: number) => n.toLocaleString("en-US");
export const times = (v: number) => `${v.toFixed(1)}×`;

export const formatRefId = (artistId: string, format: string) => `${artistId}:format:${format}`;
export const metricRefId = (artistId: string, metric: string, subject?: string | null, platform?: string) =>
  [artistId, platform, metric, subject].filter(Boolean).join(":");

/** Human name of a format key ("studio_snippet" → "Studio snippet"). */
const FORMAT_NAMES: Record<string, string> = { bts: "Behind the scenes", grwm: "Get ready with me", pov: "POV", qa: "Q&A" };
export const formatName = (format: string) => {
  const known = FORMAT_NAMES[format.toLowerCase()];
  if (known) return known;
  const s = format.replace(/[_-]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function postLabel(p: ArtistStats["posts"][number]): string {
  const views = p.views != null ? `${fmt(p.views)} views` : "views unknown";
  const mult = p.multiple != null ? ` (${times(p.multiple)} your median)` : "";
  return `${formatName(p.format ?? "post")} on ${p.platform}: ${views}${mult}`;
}

export function formatLabel(f: ArtistStats["formats"][number]): string {
  return `${formatName(f.format)} avg ${times(f.medianMultiple)} your median views (${f.posts} posts)`;
}

export function metricLabel(m: ArtistStats["metrics"][number]): string {
  const delta = m.delta7d != null ? `, ${m.delta7d >= 0 ? "+" : ""}${(m.delta7d * 100).toFixed(0)}% in 7 days` : "";
  return `${m.platform} ${m.metric.replace(/_/g, " ")}${m.subject ? ` (${m.subject})` : ""}: ${fmt(m.value)}${delta}`;
}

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
      const growth = t.growth != null ? `, +${(t.growth * 100).toFixed(0)}% this week` : "";
      this.add({ type: "trend", id: t.id, label: `${t.platform} ${t.kind}: ${t.name}${growth}` });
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

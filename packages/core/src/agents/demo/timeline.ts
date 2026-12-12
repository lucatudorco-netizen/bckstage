/**
 * Demo timeline agents: brief → idea pool → plan. Deterministic, built from
 * the persona, the stats and the calendar; every post cites real ids.
 */
import type { DataRef, IdeaPool, PersonaSheet, PlannedPostDraft, TimelineBrief } from "../../contracts";
import { addDays, daysBetween, weekdayIndex, weekdayOf, weekdayRo } from "../../lib/dates";
import { demoId } from "../../lib/demo-id";
import { humanDate, humanizeQuestions } from "../../rules/humanQuestions";
import { releaseDeadlines } from "../../rules/releaseDeadlines";
import { BANNED_FORMATS, CAPTION_RANGE, matchPillar, pillarAllows, pillarKey, ruleVerdict } from "../policy";
import { formatName, formatRefId, platformLabel, refIndexFor, vsUsual } from "../refs";
import type { AgentApi, AgentCtx, ArtistStats } from "../types";
import { captionFor, hashtagsFor, ideaTitles, kindOf, scriptFor, type Moment } from "./copy";

const PUBLISHABLE = new Set(["tiktok", "instagram", "youtube", "facebook"]);

// ---------- Brief ----------

export const brief: AgentApi["brief"] = async (_ctx, { persona, timeline, answers, preferences }) => {
  const constraints: string[] = [];
  for (const n of persona.neverDoes) {
    const why = n.from === "artist" ? "ai spus-o la început" : n.from === "rejections" ? "ai respins-o înainte" : "nu apare în postările tale";
    constraints.push(`Fără „${n.item}” (${why})`);
  }
  for (const p of preferences) {
    if (p.kind === "rejected_format" && !persona.neverDoes.some((n) => n.item.toLowerCase() === p.value.toLowerCase())) {
      constraints.push(`Fără „${p.value}” (respins ${p.learnedFrom === 1 ? "o dată" : `de ${p.learnedFrom} ori`})`);
    }
    if (p.kind === "liked_format") constraints.push(`Mai mult „${p.value}” (ți-a plăcut)`);
    if (p.kind === "note") constraints.push(p.value);
  }
  const v = persona.voice;
  const emoji = v.emoji === "none" ? "fără emoji" : v.emoji === "rare" ? "emoji rar" : "emoji des";
  constraints.push(`Caption-uri: ${CAPTION_RANGE[v.captionLength].text}, ${v.language}, ${emoji}`);
  constraints.push(`Formate: doar ${persona.contentPillars.map((p) => p.name.toLowerCase()).join(", ")}`);
  for (const [q, a] of Object.entries(answers)) constraints.push(`${q} → ${a}`);

  const openQuestions: string[] = [];
  const answered = Object.keys(answers).join(" ").toLowerCase();
  if (timeline.release && daysBetween(timeline.periodStart, timeline.release.date) >= 0 && !answered.includes("video")) {
    openQuestions.push("Videoclipul e gata înainte de lansare?");
  }
  return {
    goal: timeline.goal,
    deadline: timeline.release && timeline.type === "release_campaign" ? timeline.release.date : timeline.periodEnd,
    type: timeline.type,
    period: { start: timeline.periodStart, end: timeline.periodEnd },
    postsCount: timeline.postsCount,
    release: timeline.release ? { title: timeline.release.title, date: timeline.release.date } : null,
    constraints,
    openQuestions,
    // Asked right after the brief (before ideas and plan), like the live agent.
    questions:
      Object.keys(answers).length > 0
        ? []
        : humanizeQuestions(
            timeline.release && timeline.release.date >= timeline.periodStart
              ? [{ question: `Videoclipul pentru „${timeline.release.title}” e gata înainte de ${humanDate(timeline.release.date)}?`, options: ["Da", "Nu, după lansare"] }]
              : [{ question: "Ai un concert sau un eveniment în perioada asta?", options: ["Da", "Nu"] }],
            { releaseTitle: timeline.release?.title },
          ),
  } satisfies TimelineBrief & { questions: unknown };
};

// ---------- Idea pool ----------

type Idea = IdeaPool["ideas"][number];

function platformOf(format: string, stats: ArtistStats, persona: PersonaSheet): string {
  const counts = new Map<string, number>();
  for (const p of stats.posts) if (p.format === format && PUBLISHABLE.has(p.platform)) counts.set(p.platform, (counts.get(p.platform) ?? 0) + (p.views ?? 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (PUBLISHABLE.has(persona.audience.mainPlatform) ? persona.audience.mainPlatform : "instagram");
}

export const ideaPool: AgentApi["ideaPool"] = async (_ctx, { persona, brief, stats, trends, preferences }) => {
  const index = refIndexFor({ stats, persona, trends });
  const song = brief.release?.title ?? null;
  const aid = stats.artist.id;

  // Pillars ranked by their real multiple (code stats), then by share.
  const pillars = persona.contentPillars
    .map((p) => ({ p, key: pillarKey(p), stat: stats.formats.find((f) => f.format === pillarKey(p)) ?? null }))
    .sort((x, y) => (y.stat?.medianMultiple ?? 0) - (x.stat?.medianMultiple ?? 0) || y.p.share - x.p.share);

  const ideas: Idea[] = [];
  pillars.forEach(({ p, key, stat }, rank) => {
    const kind = kindOf(key, p.name);
    const top = stats.posts.filter((x) => x.format === key).sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, 2);
    const evidence = index.clean([
      { type: "metric", id: formatRefId(aid, key), label: "" },
      ...top.map((x) => ({ type: "post" as const, id: x.id, label: "" })),
      ...p.evidence,
    ]);
    if (evidence.length === 0) return;
    const titles = ideaTitles(kind, song, p.name).slice(0, rank < 2 ? 2 : 1);
    for (const title of titles) {
      ideas.push({
        title,
        format: key,
        platform: platformOf(key, stats, persona),
        rationale: stat
          ? `${formatName(key)}: ${vsUsual(stat.medianMultiple)}, din ${stat.posts} postări.`
          : `${p.name}: ${(p.share * 100).toFixed(0)}% din ce postezi.`,
        fitsPersonaBecause: `E unul din tipurile tale de conținut: ${(p.share * 100).toFixed(0)}% din postări.`,
        evidence,
        source: "artist_history",
      });
    }
  });

  // A similar artist's proof, only on a format the artist already does.
  const similar = persona.similarArtists[0];
  const lead = ideas[0];
  if (similar && lead) {
    ideas.push({
      ...lead,
      title: `${lead.title.split(":")[0]}, ca ${similar.name}`,
      rationale: `${similar.name}: ${similar.why}. ${lead.rationale}`,
      source: "similar_artist",
    });
  }

  const excludedTrends: IdeaPool["excluded"] = [];
  const genre = persona.genre.toLowerCase();
  const avoidsTrends = [...persona.neverDoes.map((n) => n.item), ...preferences.filter((p) => p.kind === "rejected_format").map((p) => p.value)].some(
    // "Trend sounds that aren't his tracks" still allows the style on his own beat; "Trending sounds" doesn't.
    (s) => /trend/i.test(s) && !/aren't|isn't|not (his|her|their|your|my)|nu sunt|care nu|\bnu e\b/i.test(s),
  );
  const studio = pillars.find(({ key, p }) => kindOf(key, p.name) === "studio") ?? pillars[0];
  for (const t of trends) {
    const fits = t.genre != null && t.genre.toLowerCase() === genre;
    if (!fits) {
      excludedTrends.push({ title: `${t.name} (${platformLabel(t.platform)})`, reason: t.genre ? `Trend de ${t.genre}, nu e scena ta` : "Nu ține de genul sau formatele tale" });
      continue;
    }
    if (t.kind === "sound" && avoidsTrends) {
      excludedTrends.push({ title: `${t.name} (sunet ${platformLabel(t.platform)})`, reason: "Nu folosești sunete trend: ai spus-o" });
      continue;
    }
    if (t.kind === "sound" && studio) {
      const trendRef = index.get(t.id);
      ideas.push({
        title: `${formatName(studio.key)} cu intro „${t.name.replace(/\s*\(.*\)\s*/, "").replace(/\s+intro$/i, "")}” pe beat-ul tău`,
        format: studio.key,
        platform: t.platform,
        rationale: `„${t.name}” crește ${t.growth != null ? `cu +${(t.growth * 100).toFixed(0)}% săptămâna asta ` : ""}în ${t.genre}; stilul pe piesa ta, nu pe audio-ul altcuiva.`,
        fitsPersonaBecause: `Același format ca ${studio.p.name.toLowerCase()}, cu muzica ta.`,
        evidence: [...(trendRef ? [trendRef] : []), ...index.clean(studio.p.evidence)],
        source: "trend",
      });
    }
  }

  // The influencer formats we considered and dropped, with the reason (listed first).
  const excluded: IdeaPool["excluded"] = [];
  const neverText = persona.neverDoes.map((n) => n.item).join(" | ");
  for (const b of BANNED_FORMATS) {
    if (pillarAllows(b, persona)) continue;
    if (!["dance_challenge", "skit", "fit_check", "grwm", "lip_sync"].includes(b.key)) continue;
    const said = b.pattern.test(neverText);
    excluded.push({
      title: `${b.label}${song ? ` pe „${song}”` : ""}`,
      reason: said ? "Nu e pentru tine: ai spus-o" : "Nu apare în postările tale",
    });
  }
  return { ideas, excluded: [...excluded, ...excludedTrends] };
};

// ---------- Plan ----------

type Slot = { platform: string; day: string; hour: string; evidence: DataRef[] };

const isTrapDemo = (ctx: AgentCtx) => ctx.artistId === demoId("trap/artist");

const MOMENT_OF: Record<string, Moment | undefined> = {
  announce: "announce",
  teaser: "teaser",
  countdown: "countdown",
  release: "release",
  "sustain-3": "sustain",
  "sustain-7": "sustain",
};
const MOMENT_PRIORITY = ["release", "announce", "teaser", "countdown", "sustain-3", "sustain-7"];
/** "o zi", "7 zile", "21 de zile". */
const zile = (n: number) => (n === 1 ? "o zi" : n % 100 >= 20 || (n > 0 && n % 100 === 0) ? `${n} de zile` : `${n} zile`);
const MOMENT_WHY: Record<Moment, (song: string, d: number) => string> = {
  announce: (s, d) => `Cu ${zile(d)} înainte: anunți „${s}”, data și pre-save-ul.`,
  teaser: (s, d) => `Cu ${zile(d)} înainte: încă o bucată din „${s}”.`,
  countdown: (s) => `Cu o zi înainte: numărătoarea pentru „${s}”.`,
  release: (s) => `Ziua lansării „${s}”: postarea care trimite lumea la link.`,
  sustain: (s, d) => `La ${zile(-d)} după lansare: ții „${s}” vie cât e proaspătă.`,
};

function evenly<T>(list: T[], k: number): T[] {
  if (k <= 0) return [];
  if (list.length <= k) return list;
  if (k === 1) return [list[Math.floor(list.length / 2)]!];
  return Array.from({ length: k }, (_, i) => list[Math.round((i * (list.length - 1)) / (k - 1))]!);
}

type BuildArgs = {
  idea: Idea;
  date: string;
  time: string;
  slot: Slot | null;
  moment: { key: string; moment: Moment; ref: DataRef | null } | null;
  persona: PersonaSheet;
  brief: TimelineBrief;
  n: number;
  videoAnswer: string | null;
};

function buildPost({ idea, date, time, slot, moment, persona, brief, n, videoAnswer }: BuildArgs): PlannedPostDraft {
  const pillar = matchPillar(idea.format, persona);
  const kind = kindOf(idea.format, pillar?.name ?? "");
  const song = brief.release?.title ?? null;
  const days = brief.release ? daysBetween(date, brief.release.date) : null;
  const m = moment?.moment ?? null;
  const title =
    m === "announce"
      ? `${idea.title.split(":")[0]}: anunți „${song}”`
      : m === "release"
        ? `„${song}” a ieșit: ${idea.title.split(":")[0]?.toLowerCase()}`
        : m === "countdown"
          ? `Numărătoare: „${song}” iese mâine`
          : m === "sustain"
            ? `Ține „${song}” vie: ${idea.title.split(":")[0]?.toLowerCase()}`
            : idea.title;
  let script = scriptFor(kind, song, m, pillar?.name ?? formatName(idea.format));
  const why: string[] = [idea.rationale];
  if (m && song && days != null) why.push(MOMENT_WHY[m](song, Math.abs(days)));
  if (slot) why.push(`${capitalize(weekdayRo(slot.day))} la ${slot.hour} e ora ta cea mai bună pe ${platformLabel(slot.platform)}.`);
  if (m === "release" && videoAnswer) {
    if (/^(yes|da)\b/i.test(videoAnswer)) {
      script += " Închei cu 5 secunde din videoclip.";
      why.push("Videoclipul e gata, așa că ziua lansării se încheie cu el.");
    } else {
      why.push("Videoclipul vine mai târziu, deci ziua lansării rămâne pe formatul tău cel mai bun.");
    }
  }
  const platforms = [...new Set([idea.platform, slot?.platform].filter((p): p is string => !!p && PUBLISHABLE.has(p)))];
  const purpose =
    m === "announce"
      ? "pornește numărătoarea și strânge pre-save-uri"
      : m === "teaser" || m === "countdown"
        ? "crește interesul înainte de lansare"
        : m === "release"
          ? "trimite lumea la lansare din prima zi"
          : m === "sustain"
            ? "ține ritmul din prima săptămână"
            : "te ține în feed cu formatul tău cel mai bun între datele importante";
  return {
    date,
    time,
    platforms: platforms.length ? platforms : ["instagram"],
    format: idea.format,
    title,
    script,
    caption: captionFor(persona, kind, song, m, days, n),
    hashtags: hashtagsFor(persona, kind, song),
    why: why.join(" "),
    dataRefs: [...idea.evidence, ...(moment?.ref ? [moment.ref] : []), ...(slot?.evidence.slice(0, 1) ?? [])].filter(
      (r, i, all) => all.findIndex((x) => x.id === r.id) === i,
    ),
    servesGoal: `${brief.goal}: ${purpose}.`,
  };
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function slotFor(date: string, persona: PersonaSheet, platform: string): { time: string; slot: Slot | null } {
  // bestTimes days may be English or Romanian ("Saturday" / "sâmbătă").
  const exact = persona.bestTimes.find((b) => weekdayIndex(b.day) === weekdayOf(date));
  if (exact) return { time: exact.hour, slot: exact };
  const samePlatform = persona.bestTimes.find((b) => b.platform === platform) ?? persona.bestTimes[0];
  return { time: samePlatform?.hour ?? "19:00", slot: null };
}

export const plan: AgentApi["plan"] = async (ctx, { persona, brief, ideas, calendar, answers, feedback, noMoreQuestions }) => {
  const pool = ideas.ideas;
  const videoAnswer = Object.entries(answers).find(([q]) => /video/i.test(q))?.[1] ?? null;
  const releaseRef = calendar.fixed.find((f) => f.ref?.type === "release")?.ref ?? null;

  // Critic feedback: one replacement per rejected post, same date and time.
  if (feedback?.length) {
    const posts = feedback.map((f, i) => {
      const same = pool.find((x) => x.format === f.post.format);
      const voiceOnly = f.reason && /caption|why doesn't point|emoji|motivul nu/i.test(f.reason);
      // Prefer the pillar the critic's fix names; rotate by day so replacements don't all repeat one idea.
      const others = pool.filter((x) => x.format !== f.post.format && x.source === "artist_history");
      const named = others.filter((x) => f.fix && matchPillar(x.format, persona) && f.fix.toLowerCase().includes(matchPillar(x.format, persona)!.name.toLowerCase()));
      const rot = <T,>(list: T[]) => (list.length ? [...list.slice(Number(f.post.date.slice(8)) % list.length), ...list.slice(0, Number(f.post.date.slice(8)) % list.length)] : list);
      const candidates = [...(voiceOnly && same ? [same] : []), ...rot(named), ...others];
      for (const idea of candidates) {
        const post = buildPost({ idea, date: f.post.date, time: f.post.time, slot: null, moment: null, persona, brief, n: i + 3, videoAnswer });
        if (ruleVerdict(persona, [], post).verdict === "approve") return { ...post, why: `${post.why} Înlocuiește „${f.post.title}”: ${f.reason}` };
      }
      return { ...f.post, dataRefs: f.post.dataRefs.length ? f.post.dataRefs : (pool[0]?.evidence ?? []) };
    });
    return { posts, questions: [] };
  }

  const taken = new Set(calendar.taken.map((t) => t.date));
  const start = brief.period.start > calendar.today ? brief.period.start : calendar.today;
  const free: string[] = [];
  for (let d = start; d <= brief.period.end; d = addDays(d, 1)) if (!taken.has(d)) free.push(d);
  const used = new Set<string>();
  const count = Math.min(brief.postsCount, free.length);
  const lead = pool.find((x) => x.source === "artist_history") ?? pool[0];
  const posts: PlannedPostDraft[] = [];
  if (!lead) return { posts: [], questions: [] };

  // 1. Release deadlines that need a post, most important first.
  if (brief.release) {
    const deadlines = releaseDeadlines(brief.release.date, brief.release.title)
      .filter((d) => MOMENT_OF[d.key])
      .sort((a, b) => MOMENT_PRIORITY.indexOf(a.key) - MOMENT_PRIORITY.indexOf(b.key));
    const maxRelease = Math.ceil(count * 0.6);
    for (const d of deadlines) {
      if (posts.length >= maxRelease) break;
      const date = [d.date, addDays(d.date, d.offset > 0 ? 1 : -1)].find((x) => free.includes(x) && !used.has(x));
      if (!date) continue;
      used.add(date);
      const fixedRef = calendar.fixed.find((f) => f.date === d.date && f.ref)?.ref ?? releaseRef;
      // Release moments go on the strongest pillar; the teaser goes on a visual pillar when there is one.
      const idea = (d.key === "teaser" ? pool.find((x) => kindOf(x.format) === "visual") : null) ?? lead;
      const { time, slot } = slotFor(date, persona, idea.platform);
      posts.push(buildPost({ idea, date, time, slot, moment: { key: d.key, moment: MOMENT_OF[d.key]!, ref: fixedRef }, persona, brief, n: posts.length, videoAnswer }));
    }
  }

  // 2. Fill the rest on the artist's best weekdays, spread over the period.
  const bestDays = new Set(persona.bestTimes.map((b) => weekdayIndex(b.day)));
  const nearUsed = (d: string) => used.has(d) || used.has(addDays(d, 1)) || used.has(addDays(d, -1));
  const preferred = free.filter((d) => bestDays.has(weekdayOf(d)) && !nearUsed(d));
  let picks = evenly(preferred, count - posts.length);
  if (picks.length < count - posts.length) {
    const rest = free.filter((d) => !used.has(d) && !picks.includes(d));
    picks = [...picks, ...evenly(rest, count - posts.length - picks.length)];
  }
  const fillers = pool.filter((x) => x.source !== "similar_artist");
  picks.sort().forEach((date, i) => {
    used.add(date);
    const idea = fillers[i % fillers.length] ?? lead;
    const { time, slot } = slotFor(date, persona, idea.platform);
    posts.push(buildPost({ idea, date, time, slot, moment: null, persona, brief, n: posts.length, videoAnswer }));
  });
  posts.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  // The trap demo always gets one influencer idea, so the critic visibly rejects it (plan/03).
  if (isTrapDemo(ctx) && posts.length >= 3) {
    const i = posts.findLastIndex((p) => !/announce|is out|countdown|anunți|a ieșit|numărătoare/i.test(p.title));
    const target = posts[i];
    if (target) {
      posts[i] = {
        ...target,
        platforms: ["tiktok"],
        format: "Dance challenge",
        title: `Provocare de dans pe refrenul ${brief.release?.title ? `„${brief.release.title}”` : "nou"}`,
        script: "15s, crew-ul pe stradă face o mișcare simplă pe refren. Primele 2 secunde: drop-ul, toți se mișcă odată. Cere-le fanilor să facă stitch.",
        caption: "fă și tu",
        hashtags: [`#${(brief.release?.title ?? "new").toLowerCase()}challenge`],
        why: "Provocările de dans răspândesc piesele repede pe TikTok.",
      };
    }
  }

  const questions: { question: string; options: string[] | null }[] = [];
  if (Object.keys(answers).length === 0 && !noMoreQuestions) {
    questions.push(
      brief.release && brief.release.date >= start
        ? { question: "Videoclipul e gata înainte de lansare?", options: ["Da", "Nu, după"] }
        : { question: "Ai un concert sau un eveniment în perioada asta?", options: ["Da", "Nu"] },
    );
  }
  return { posts, questions };
};

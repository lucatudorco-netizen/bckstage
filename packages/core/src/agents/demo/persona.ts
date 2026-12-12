/**
 * Demo persona agents. Demo artists get their golden rider from the fixtures
 * (rebuilt for today); any other artist gets a rider built from the stats.
 */
import type { PersonaDraft, PersonaSheet } from "../../contracts";
import { buildContext, demoArtists, type DemoArtistKey } from "../../fixtures";
import { todayIn, weekdayRo } from "../../lib/dates";
import { median } from "../../rules/stats";
import { hasEmoji, itemMatches } from "../policy";
import { formatName, formatRefId, platformLabel, refIndexFor, times, vsUsual } from "../refs";
import { gapFor, splitNeverDo } from "../shared";
import type { AgentApi, ArtistStats } from "../types";

const round2 = (n: number) => Math.round(n * 100) / 100;
const fmt = (n: number) => Math.round(n).toLocaleString("ro-RO");

function goldenPersona(stats: ArtistStats): PersonaSheet | null {
  const key = stats.artist.demoKey as DemoArtistKey | null;
  if (!key || !(key in demoArtists)) return null;
  const fx = demoArtists[key];
  return fx.persona(buildContext(fx, todayIn()));
}

const words = (s: string) => s.split(/\s+/).filter((w) => w && !w.startsWith("#") && /[\p{L}\p{N}]/u.test(w)).length;
const ROMANIAN = /[ăâîșțşţ]|\b(și|că|nu|pe|în|cu|mai|azi|voi|asta)\b/i;

function voiceFrom(stats: ArtistStats): PersonaDraft["voice"] {
  const captions = stats.posts.map((p) => p.caption.trim()).filter(Boolean);
  const med = median(captions.map(words));
  const captionLength: PersonaDraft["voice"]["captionLength"] = med <= 3 ? "1-3 words" : med >= 12 ? "long" : "short";
  const romanian = captions.filter((c) => ROMANIAN.test(c)).length > captions.length / 2;
  const allLower = captions.length > 0 && captions.every((c) => c === c.toLowerCase());
  const emojiShare = captions.length ? captions.filter(hasEmoji).length / captions.length : 0;
  const top = [...stats.posts].sort((a, b) => (b.multiple ?? 0) - (a.multiple ?? 0));
  const examples = [...new Set(top.map((p) => p.caption.trim()).filter(Boolean))].slice(0, 5);
  return {
    tone: captionLength === "1-3 words" ? "Minimal, lasă muzica să vorbească" : captionLength === "long" ? "Reflexiv, spune povestea din spatele muzicii" : "Direct și prietenos",
    captionLength,
    language: `${romanian ? "Română" : "Engleză"}${allLower ? ", litere mici" : ""}`,
    emoji: emojiShare === 0 ? "none" : emojiShare < 0.3 ? "rare" : "frequent",
    examples,
  };
}

function mainPlatform(stats: ArtistStats): string {
  const followers = stats.metrics.filter((m) => /followers|subscribers/.test(m.metric)).sort((a, b) => b.value - a.value)[0];
  if (followers) return followers.platform;
  const counts = new Map<string, number>();
  for (const p of stats.posts) counts.set(p.platform, (counts.get(p.platform) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "instagram";
}

/** A rider built only from what the stats show. Nothing invented: unknowns become data gaps. */
export function personaFromStats(stats: ArtistStats): PersonaDraft {
  const a = stats.artist;
  const index = refIndexFor({ stats });
  const byShare = [...stats.formats].sort((x, y) => y.share - x.share).slice(0, 5);
  const best = stats.formats[0];
  const postsOf = (format: string) => stats.posts.filter((p) => p.format === format).sort((x, y) => (y.views ?? 0) - (x.views ?? 0));
  const followerMax = Math.max(0, ...stats.metrics.filter((m) => /followers|subscribers|listeners/.test(m.metric)).map((m) => m.value));
  const formatsText = byShare.slice(0, 3).map((f) => formatName(f.format).toLowerCase());

  const neverDoes: PersonaDraft["neverDoes"] = [];
  if (stats.posts.length >= 5 && !stats.formats.some((f) => /talk|fan|vlog|story|q_?a/i.test(f.format))) {
    neverDoes.push({ item: "Vorbit la cameră", reason: `Niciuna din cele ${stats.posts.length} postări nu e vorbită`, from: "data" });
  }
  const sounds = stats.posts.map((p) => p.sound).filter((s): s is string => !!s);
  if (stats.posts.length >= 5 && sounds.every((s) => s.toLowerCase().includes(a.name.toLowerCase()))) {
    neverDoes.push({ item: "Sunete trend care nu sunt muzica ta", reason: "Toate sunetele din postările tale sunt muzica ta", from: "data" });
  }

  const gaps = stats.missing.map(gapFor);
  gaps.push({ what: "Artiști asemănători", impact: "Încă nu te putem compara cu scena ta", fix: "Numește 2-3 artiști cu care ai cânta pe aceeași scenă" });

  return {
    who: [
      `${a.name} e artist${a.genre.trim() ? ` de ${a.genre.trim().toLowerCase()}` : ""}${a.city ? ` din ${a.city}` : ""}.`,
      formatsText.length ? `Postează mai ales: ${formatsText.join(", ")}.` : "Încă nu avem destule postări ca să vedem un tipar.",
      best ? `Cel mai bine merg: ${formatName(best.format).toLowerCase()}, ${vsUsual(best.medianMultiple)}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
    genre: a.genre,
    scene: [a.city, a.genre].filter(Boolean).join(" "),
    careerStage: followerMax >= 250_000 ? "established" : followerMax >= 30_000 ? "developing" : "emerging",
    contentPillars: byShare.map((f) => ({
      name: formatName(f.format),
      share: round2(f.share),
      evidence: index.clean([{ type: "metric", id: formatRefId(a.id, f.format), label: "" }, ...postsOf(f.format).slice(0, 2).map((p) => ({ type: "post" as const, id: p.id, label: "" }))]),
    })),
    neverDoes,
    voice: voiceFrom(stats),
    topPosts: [...stats.posts]
      .filter((p) => p.views != null)
      .sort((x, y) => (y.multiple ?? 0) - (x.multiple ?? 0))
      .slice(0, 3)
      .map((p) => ({ postId: p.id, why: `${formatName(p.format ?? "postare")} pe ${platformLabel(p.platform)}: ${fmt(p.views!)} vizualizări${p.multiple != null ? ` (${times(p.multiple)} față de o postare obișnuită)` : ""}` })),
    bestTimes: stats.bestSlots.map((s) => ({
      platform: s.platform,
      day: weekdayRo(s.day),
      hour: s.hour,
      evidence: index.clean(s.postIds.map((id) => ({ type: "post" as const, id, label: "" }))),
    })),
    audience: { topCities: a.city ? [a.city] : [], mainPlatform: mainPlatform(stats) },
    similarArtists: [],
    dataGaps: gaps,
  };
}

export const draftPersona: AgentApi["draftPersona"] = async (_ctx, { stats }) => {
  const golden = goldenPersona(stats);
  if (golden) {
    const { selfVsData: _omit, ...draft } = golden;
    return draft;
  }
  return personaFromStats(stats);
};

/** Where what the artist says differs from what the numbers show. */
function selfVsDataFrom(stats: ArtistStats, answers: NonNullable<Parameters<AgentApi["finalizePersona"]>[1]["answers"]>): PersonaSheet["selfVsData"] {
  const out: PersonaSheet["selfVsData"] = [];
  const said = `${answers.goal} ${answers.threeWords.join(" ")}`.toLowerCase();
  const byPlatform = new Map<string, number[]>();
  for (const p of stats.posts) if (p.views != null) byPlatform.set(p.platform, [...(byPlatform.get(p.platform) ?? []), p.views]);
  const medians = [...byPlatform].map(([platform, v]) => ({ platform, median: median(v) })).sort((x, y) => y.median - x.median);
  const named = medians.find((m) => said.includes(m.platform));
  const top = medians[0];
  if (named && top && named.platform !== top.platform) {
    out.push({
      claim: `Obiectivul tău e pe ${platformLabel(named.platform)}`,
      reality: `Pe ${platformLabel(named.platform)} ai de obicei ${fmt(named.median)} vizualizări; pe ${platformLabel(top.platform)}, ${fmt(top.median)}`,
    });
  }
  const mostPosted = [...stats.formats].sort((x, y) => y.share - x.share)[0];
  const best = stats.formats[0];
  if (mostPosted && best && mostPosted.format !== best.format) {
    out.push({
      claim: `Postezi cel mai des ${formatName(mostPosted.format).toLowerCase()} (${(mostPosted.share * 100).toFixed(0)}% din postări)`,
      reality: `${formatName(best.format)}: ${vsUsual(best.medianMultiple)}; ${formatName(mostPosted.format).toLowerCase()}: ${vsUsual(mostPosted.medianMultiple)}`,
    });
  }
  return out;
}

export const finalizePersona: AgentApi["finalizePersona"] = async (_ctx, { draft, answers, stats }) => {
  const golden = goldenPersona(stats);
  const neverDoes = [...draft.neverDoes];
  const extra = [...(golden?.neverDoes.filter((n) => n.from === "artist").map((n) => n.item) ?? []), ...splitNeverDo(answers?.neverDo)];
  for (const item of extra) {
    if (!neverDoes.some((n) => itemMatches(item, n.item) || itemMatches(n.item, item) || n.item.toLowerCase() === item.toLowerCase())) {
      neverDoes.push({ item, reason: "Ai spus-o la început", from: "artist" });
    }
  }
  const selfVsData = !answers ? [] : golden ? golden.selfVsData : selfVsDataFrom(stats, answers);
  return { ...draft, neverDoes, selfVsData };
};

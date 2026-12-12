/**
 * Demo critic, caption, daily insight and cover agents.
 */
import type { DataRef, MascotMessage, Recommendation } from "../../contracts";
import { daysBetween } from "../../lib/dates";
import { humanDate } from "../../rules/humanQuestions";
import { captionLengthOk, captionVerdict, hasEmoji, matchPillar, ruleVerdict } from "../policy";
import { formatName, formatRefId, metricLabel, metricRefId, refIndexFor, vsUsual } from "../refs";
import { cleanHashtags, growthSpike, poseFor, type DailyInput } from "../shared";
import type { AgentApi } from "../types";
import { captionFor, hashtagsFor, kindOf } from "./copy";

// ---------- Critic ----------

export const critique: AgentApi["critique"] = async (_ctx, { persona, preferences, posts }) => ({
  verdicts: posts.map((post, postIndex) => ({ postIndex, ...ruleVerdict(persona, preferences, post) })),
});

export const critiqueCaption: AgentApi["critiqueCaption"] = async (_ctx, { persona, caption }) => ({
  verdicts: [{ postIndex: 0, ...captionVerdict(persona, caption) }],
});

// ---------- Caption ----------

export const caption: AgentApi["caption"] = async (_ctx, { persona, post }) => {
  const pillar = matchPillar(post.format, persona);
  const kind = kindOf(post.format, pillar?.name ?? "", post.title);
  const fits = post.caption.trim() && captionLengthOk(post.caption, persona.voice.captionLength).ok && !(persona.voice.emoji === "none" && hasEmoji(post.caption));
  const song = /[„“]([^”]+)”/.exec(post.title)?.[1] ?? null;
  const text = fits ? post.caption.trim() : captionFor(persona, kind, song, null, null, post.title.length);
  const tags = hashtagsFor(persona, kind, song);
  if (tags.length < 2) tags.push(`#${kind === "generic" ? "newmusic" : kind}`);
  return { caption: text, hashtags: cleanHashtags(tags, 4) };
};

// ---------- Daily insight ----------

/** Refs + numbers the demo may quote: everything comes from the input. */
function facts(input: DailyInput) {
  const aid = input.stats.artist.id;
  const index = refIndexFor({ stats: input.stats, persona: input.persona, trends: input.trends, refs: input.refs });
  const topFormat = input.stats.formats[0] ?? null;
  const formatRef = topFormat ? (index.get(formatRefId(aid, topFormat.format)) ?? null) : null;
  const spike = growthSpike(input.stats);
  const spikeRef = spike ? (index.get(metricRefId(aid, spike.metric, spike.subject, spike.platform)) ?? null) : null;
  const formatOf = (format: string) => input.stats.formats.find((f) => f.format === format) ?? null;
  return { index, topFormat, formatRef, spike, spikeRef, formatOf, aid };
}

/** „title”, unless the title already carries its own quotes. */
const q = (title: string) => (/[„“"«]/.test(title) ? title : `„${title}”`);
const pct = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(0)}%`;
const nonEmpty = (refs: (DataRef | null | undefined)[]) => refs.filter((r): r is DataRef => !!r).filter((r, i, all) => all.findIndex((x) => x.id === r.id) === i);

export const dailyInsights: AgentApi["dailyInsights"] = async (_ctx, input) => {
  const pose = poseFor(input);
  const f = facts(input);
  const given = f.index.clean(input.refs);
  const top = f.topFormat;
  const topName = top ? formatName(top.format).toLowerCase() : null;

  let text: string;
  let deepLink: string | null = "/calendar";
  let mascotRefs: DataRef[] = [];
  if (input.missedYesterday) {
    text = top
      ? `Ieri ai ratat ${q(input.missedYesterday.title)}. Postează azi, la ora ta. ${formatName(top.format)}: ${vsUsual(top.medianMultiple)}.`
      : `Ieri ai ratat ${q(input.missedYesterday.title)}. Postează azi, la ora ta.`;
    deepLink = `/post/${input.missedYesterday.id}`;
    mascotRefs = nonEmpty([f.formatRef]);
  } else if (pose === "nudge" && input.nextDeadline && daysBetween(input.today, input.nextDeadline.date) <= 3) {
    const d = daysBetween(input.today, input.nextDeadline.date);
    const when = d <= 0 ? "azi" : d === 1 ? "mâine" : `în ${d} zile`;
    text = `Termen ${when}: ${input.nextDeadline.title}. ${input.todayPost ? "Postarea de azi îl pregătește." : "Pregătește-l azi, ca să nu fie grabă."}`;
    deepLink = input.todayPost ? `/post/${input.todayPost.id}` : "/calendar";
  } else if (input.todayPost) {
    const fs = f.formatOf(input.todayPost.format);
    text = fs
      ? `Azi postezi ${q(input.todayPost.title)}. ${formatName(fs.format)}: ${vsUsual(fs.medianMultiple)}.`
      : `Azi postezi ${q(input.todayPost.title)}. Filmează dintr-o dublă și postează la ora ta.`;
    deepLink = `/post/${input.todayPost.id}`;
    mascotRefs = fs ? nonEmpty([f.index.get(formatRefId(f.aid, fs.format))]) : [];
  } else if (f.spike) {
    text = `${metricLabel(f.spike)}. Continuă ce te-a adus aici.`;
    deepLink = "/analytics";
    mascotRefs = nonEmpty([f.spikeRef]);
  } else {
    text = top ? `Azi n-ai nimic de postat. Filmează pentru mai târziu: ${topName}, ${vsUsual(top.medianMultiple)}.` : "Azi n-ai nimic de postat. Bună zi să filmezi ceva pentru mai târziu.";
    mascotRefs = nonEmpty([f.formatRef]);
  }

  const recommendations: Recommendation[] = [];
  const push = (r: Omit<Recommendation, "dataRefs">, refs: (DataRef | null | undefined)[]) => {
    const dataRefs = nonEmpty(refs);
    // A recommendation without data behind it isn't one (contract: dataRefs.min(1)).
    if (dataRefs.length > 0 && recommendations.length < 3) recommendations.push({ ...r, dataRefs });
  };

  if (input.missedYesterday && top) {
    push(
      {
        title: "Recuperează ziua de ieri",
        body: `Postează azi ${q(input.missedYesterday.title)}, nu o sări.`,
        why: `Pauzele te costă vizualizări, iar formatul tău cel mai bun e ${topName} (${vsUsual(top.medianMultiple)}).`,
        action: { label: "Deschide postarea", deepLink: `/post/${input.missedYesterday.id}` },
      },
      [f.formatRef, ...given.slice(0, 1)],
    );
  }
  if (f.spike) {
    push(
      {
        title: f.spike.subject ? `Nu lăsa „${f.spike.subject}” să se răcească` : "Nu lăsa creșterea să se oprească",
        body: "Crește repede săptămâna asta. Ține următoarele postări pe asta.",
        why: `${metricLabel(f.spike)} (${f.spike.source === "demo" ? "Simulat" : f.spike.source}, ${humanDate(f.spike.capturedAt.slice(0, 10))}).`,
        action: { label: "Vezi statisticile", deepLink: "/analytics" },
      },
      [f.spikeRef, f.formatRef],
    );
  }
  if (input.goal) {
    const g = input.goal;
    if (g.current != null && top) {
      push(
        {
          title: `${g.title}: ${Math.round((g.current / g.target) * 100)}% făcut`,
          body: `${g.current.toLocaleString("ro-RO")} din ${g.target.toLocaleString("ro-RO")}. Păstrează ${topName} în plan: asta îți mișcă cifrele.`,
          why: `${formatName(top.format)}: ${vsUsual(top.medianMultiple)}.`,
          action: { label: "Vezi săptămâna", deepLink: "/calendar" },
        },
        [...given.slice(0, 1), f.formatRef],
      );
    } else if (g.current == null && given.length > 0) {
      push(
        {
          title: `Încă nu putem urmări „${g.title}”`,
          body: "Nu avem încă cifra din spatele obiectivului. Conectează contul și o urmărim în fiecare dimineață.",
          why: "Fără cifră am ghici, și noi nu ghicim.",
          action: { label: "Conectează conturi", deepLink: "/profile" },
        },
        given.slice(0, 1),
      );
    }
  }
  if (recommendations.length === 0 && top) {
    push(
      {
        title: `Mizează pe ${topName}`,
        body: `Următorul loc liber din plan: ${topName}.`,
        why: `${formatName(top.format)}: ${vsUsual(top.medianMultiple)}, din ${top.posts} postări.`,
        action: { label: "Vezi săptămâna", deepLink: "/calendar" },
      },
      [f.formatRef],
    );
  }

  // Only attach refs when the text quotes a number (contract: optional mascot dataRefs).
  const mascot: MascotMessage & { dataRefs?: DataRef[] } = { text, pose, deepLink };
  if (/\d/.test(text) && mascotRefs.length) mascot.dataRefs = mascotRefs;
  return { mascotMessage: mascot, recommendations };
};

// ---------- Covers ----------

/** Demo never reads numbers from an image: inventing them would break rule #2. */

export const coverPrompts: AgentApi["coverPrompts"] = async (_ctx, { persona, release, mood }) => {
  const moodText = mood.length ? mood.join(", ") : (persona?.voice.tone.toLowerCase() ?? "honest");
  const genre = persona?.genre.toLowerCase() ?? "independent";
  const place = persona?.audience.topCities[0] ?? persona?.scene ?? "the artist's city";
  const title = release.title;
  return {
    prompts: [
      `Square album cover for the ${genre} single “${title}”. A single object that stands for the song, shot close on a plain surface, hard side light, deep shadows, ${moodText} mood, muted palette with one accent color, 35mm film grain, no text, no people.`,
      `Square album cover, ${genre}, “${title}”. An empty street in ${place} at night, wet asphalt reflecting one light source, long exposure, ${moodText} atmosphere, cinematic framing, subtle grain, no text, no recognizable faces.`,
      `Square album cover for “${title}”. Abstract texture inspired by ${moodText}: layered paper, paint and light leaks, tactile and handmade, limited palette, centered composition with breathing room, no letters, no logos.`,
      `Square album cover, ${genre} single “${title}”. A silhouette seen from behind in a wide landscape that fits ${place}, low sun, soft haze, ${moodText} feeling, medium format photo look, natural colors, no text.`,
    ],
  };
};

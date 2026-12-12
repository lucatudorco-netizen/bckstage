/**
 * Copy bank of the demo agents: deterministic scripts and captions per kind
 * of content pillar. Titles and scripts are Romanian (the app's language,
 * plan/20); captions follow the artist's voice (language, caption length, emoji).
 */
import type { PersonaSheet } from "../../contracts";
import { captionLengthOk, hasEmoji } from "../policy";

export type Kind =
  | "story"
  | "studio"
  | "fans"
  | "acoustic"
  | "outdoors"
  | "live"
  | "bts"
  | "lyric"
  | "visual"
  | "drive"
  | "road"
  | "tryout"
  | "generic";

// English keys/names plus the Romanian pillar names (format keys come first in the text, so they decide for known formats).
const KIND_RULES: [Kind, RegExp][] = [
  ["story", /\bstor(y|ies)\b|\bpovest/i],
  ["lyric", /lyric|\bversuri/i],
  ["studio", /studio|snippet|session|beat/i],
  ["fans", /\bfans?\b|talk|comment|q ?& ?a|\bfan(i|ii|ilor)\b|\bvorb/i],
  ["acoustic", /acoustic|piano|stripped|unplugged|acustic/i],
  ["drive", /drive|night ride|\bcondus/i],
  ["road", /road|travel|nature|journey|\bdrum\b/i],
  ["outdoors", /outdoor|guitar|hill|forest|chitar/i],
  ["live", /\blive\b|crew|concert|show|performance|gig/i],
  ["bts", /behind|bts|making|rehearsal|culise|repeti/i],
  ["visual", /visual|teaser|cover|artwork|dark|vizual|copert/i],
  ["tryout", /tr(y|ies)|short|încerc/i],
];

/** Which kind of content a format/pillar is, from its key or name. */
export function kindOf(...names: string[]): Kind {
  const text = names.join(" ").replace(/[_-]+/g, " ");
  return KIND_RULES.find(([, re]) => re.test(text))?.[0] ?? "generic";
}

export type Moment = "announce" | "teaser" | "countdown" | "release" | "sustain";

/** Idea titles per kind (Romanian). `song` = the release title or null. */
export function ideaTitles(kind: Kind, song: string | null, pillarName: string): string[] {
  const s = song ? `„${song}”` : null;
  const crew = /crew/i.test(pillarName);
  switch (kind) {
    case "studio":
      return s ? [`Fragment din studio: hook-ul ${song}`, `Studio: a doua strofă din ${s}`] : ["Fragment din studio: hook-ul nou", "Studio: o strofă nelansată"];
    case "live":
      return crew
        ? [s ? `Crew-ul aude ${s} prima dată` : "Crew-ul aude piesa nouă prima dată", "Live cu crew-ul: cel mai tare refren"]
        : [s ? `Live: refrenul din ${s} cu publicul` : "Live: refrenul cu publicul", "Repetiție: piesa care deschide concertul"];
    case "acoustic":
      return s ? [`${s} acustic: a doua strofă`, `${s} acustic, integral, dintr-o dublă`] : ["Varianta acustică: a doua strofă", "Varianta acustică integrală, dintr-o dublă"];
    case "fans":
      return s ? [`Răspund la comentariile despre ${s}`, `Ce vers din ${s} e al tău?`] : ["Răspund la comentarii", "Ce vers e al tău?"];
    case "bts":
      return [s ? `Repetiție cu trupa: ${s}` : "Repetiție cu trupa", s ? `Cum s-a făcut ${s}` : "O zi în studio"];
    case "lyric":
      return [s ? `Versul pe care era să-l tai din ${s}` : "Versul pe care era să-l tai", "O strofă care n-a intrat"];
    case "visual":
      return s ? [`Teaser: coperta ${s}`, `Vizual întunecat: numărătoare pentru ${s}`] : ["Teaser vizual întunecat", "Detaliu din copertă, zoom lent"];
    case "drive":
      return [s ? `Condus noaptea, ${s} instrumental` : "Condus noaptea, instrumental nou"];
    case "road":
      return ["Pe drum cu chitara", "Peisajul din care a ieșit o piesă"];
    case "outdoors":
      return [s ? `${s} în natură, o strofă întreagă` : "O piesă în natură, o strofă întreagă", "Chitară la răsărit, dintr-o dublă"];
    case "story":
      return s ? [`Povestea din spatele ${s}`, `Versul rescris din ${s}`] : ["Povestea din spatele unei piese", "Versul rescris de unsprezece ori"];
    case "tryout":
      return [s ? `Un refren din ${s}, 15 secunde` : "Un refren, 15 secunde"];
    default:
      return [s ? `${pillarName}: ${s}` : pillarName];
  }
}

/** Hook-first script (Romanian): shot, length, what to film and the first 2 seconds. */
export function scriptFor(kind: Kind, song: string | null, moment: Moment | null, pillarName: string): string {
  const din = song ? `din „${song}”` : "din piesă";
  const end =
    moment === "announce"
      ? " La final: data lansării."
      : moment === "countdown"
        ? " La final: „mâine”."
        : moment === "release"
          ? " La final: „a ieșit”, link în bio."
          : moment === "teaser"
            ? " Taie brusc înainte de refren."
            : "";
  const base: Record<Kind, string> = {
    studio: `15s, telefonul pe birou, doar lampa din studio. Primele 2 secunde: cel mai tare moment ${din}, fără intro. O dublă, fără vorbit, tăiat pe beat.`,
    live: `20s din mijlocul publicului, telefonul jos. Primele 2 secunde: refrenul strigat de toți. Fără text pe ecran.`,
    acoustic: `30s acasă, lumină caldă, o dublă. Primele 2 secunde: primul vers ${din}, fără intro. Termină pe ultimul acord.`,
    fans: `Camera frontală, 20s. Primele 2 secunde: un comentariu real despre piesă pe ecran. Răspunde scurt, apoi cântă versul citat.`,
    bts: `25s de clipuri de la repetiție, sunet natural. Primele 2 secunde: momentul în care trupa intră pe piesă. Fără voce peste.`,
    lyric: `10s, cadru fix cu versul pe ecran. Primele 2 secunde: versul cântat când apare textul.`,
    visual: `6-8s, coperta cu zoom lent. Primele 2 secunde: cel mai întunecat cadru și prima notă ${din}.`,
    road: `20s de pe drum: peisajul prin geam, apoi chitara pe bancheta din spate. Primele 2 secunde: cel mai larg cadru cu drumul.`,
    drive: `12s de pe locul din dreapta, noaptea, fără față. Primele 2 secunde: intră beat-ul ${din} când pornește mașina. Doar instrumental.`,
    outdoors: `60s afară cu chitara, larg, apoi aproape. Primele 2 secunde: primul acord, cu peisajul în spate. Prima strofă și refrenul ${din}.`,
    story: `60-75s afară, cu chitara. Primele 2 secunde: prima propoziție din povestea piesei. 3-4 propoziții, apoi prima strofă.`,
    tryout: `15s, vertical, aproape de chitară. Primele 2 secunde: hook-ul ${din}.`,
    generic: `20s: ${pillarName.toLowerCase()}. Primele 2 secunde: cel mai tare moment, fără intro. O dublă.`,
  };
  return base[kind] + end;
}

const isRomanian = (persona: PersonaSheet) => /romanian|română|romana/i.test(persona.voice.language);
const lower = (persona: PersonaSheet) => /lowercase|litere mici/i.test(persona.voice.language);

function ro(kind: Kind, len: PersonaSheet["voice"]["captionLength"], song: string | null, moment: Moment | null, days: number | null, i: number): string {
  const t = song ?? "piesa nouă";
  if (len === "1-3 words") {
    if (moment === "announce") return `${t.toLowerCase()}. ${days ?? ""}.`.replace(" .", "");
    if (moment === "teaser") return days != null ? `${days}.` : "curând";
    if (moment === "countdown") return "mâine.";
    if (moment === "release") return `${t.toLowerCase()}. afară.`;
    return "încă una";
  }
  if (len === "short") {
    if (moment === "announce") return `${t} iese în ${days} zile. pre-save în bio`;
    if (moment === "countdown") return `mâine iese ${t}`;
    if (moment === "release") return `${t} e afară. link în bio`;
    const bank: Partial<Record<Kind, string[]>> = {
      studio: [`${t}, din studio`, "încă o noapte în studio"],
      live: ["toată sala, un singur refren", "crew-ul meu, aseară"],
      acoustic: [`${t}, doar eu și pianul`, "varianta acustică, dintr-o dublă"],
      fans: [`voi ce vers din ${t} ați ales?`, "vă răspund la comentarii"],
      bts: ["repetiție înainte de concert", `cum s-a făcut ${t}`],
    };
    const list = bank[kind];
    return list ? list[i % list.length]! : `${t}, pentru voi`;
  }
  // long: a story, 2-3 sentences
  const song_ = song ? `«${song}»` : "piesa asta";
  if (moment === "announce")
    return `Peste ${days} zile iese ${song_}. Am lucrat la ea mai mult decât la orice altceva anul ăsta și abia aștept să o auziți întreagă. Linkul de pre-save e în bio.`;
  if (moment === "countdown") return `Mâine iese ${song_}. Am ascultat-o azi pentru ultima dată înainte să fie a voastră și încă mă emoționează la fel ca prima dată.`;
  if (moment === "release") return `${song_} e de azi a voastră. Mulțumesc tuturor celor care au ascultat-o pe bucăți până acum. Spuneți-mi ce vers v-a rămas în minte.`;
  const bank: Partial<Record<Kind, string[]>> = {
    story: [
      `${song_} are o poveste pe care n-am spus-o până acum. Am scris-o într-o perioadă în care drumul era mai lung decât credeam. Vă spun în video de unde a pornit.`,
      `Un vers din ${song_} l-am rescris de mai multe ori decât aș vrea să recunosc. Azi vă spun de ce a fost atât de greu și de ce a meritat.`,
    ],
    outdoors: [
      `Am urcat azi cu chitara până unde se termină drumul. Am cântat ${song_} pentru vale și pentru voi. Unde o ascultați voi de obicei?`,
      `Dimineață devreme, ceață peste deal și o chitară. Uneori cele mai sincere variante ale unei piese se întâmplă departe de orice studio.`,
    ],
    live: [
      `Un minut din concertul de aseară. Sala a cântat refrenul cu mine și n-o să uit asta curând. Ne vedem la următorul concert, biletele sunt în bio.`,
      `Am repetat azi piesa cu care o să deschid concertul. E prima dată când o cânt așa în fața voastră, așa că vă las aici o bucată din repetiție.`,
    ],
    road: [`Drum lung, chitara pe bancheta din spate și o piesă care nu-mi iese din cap. Uneori drumul scrie cântecele în locul meu.`],
    drive: [`Drum lung, chitara pe bancheta din spate și o piesă care nu-mi iese din cap. Uneori drumul scrie cântecele în locul meu.`],
  };
  const list = bank[kind] ?? [
    `Vă las aici o bucată din ce lucrez acum. Am stat mult până să o arăt, dar cred că e momentul. Spuneți-mi sincer ce simțiți când o ascultați.`,
  ];
  return list[i % list.length]!;
}

function en(kind: Kind, len: PersonaSheet["voice"]["captionLength"], song: string | null, moment: Moment | null, days: number | null, i: number): string {
  const t = song ?? "the new one";
  if (len === "1-3 words") {
    if (moment === "announce") return `${t.toLowerCase()}. ${days ?? ""}.`.replace(" .", "");
    if (moment === "teaser") return days != null ? `${days} days.` : "soon";
    if (moment === "countdown") return "tomorrow.";
    if (moment === "release") return "out now.";
    return "still here";
  }
  if (len === "short") {
    if (moment === "announce") return `${t} is out in ${days} days. pre-save in bio`;
    if (moment === "countdown") return `${t} is out tomorrow`;
    if (moment === "release") return `${t} is out. link in bio`;
    const bank: Partial<Record<Kind, string[]>> = {
      acoustic: [`the ${t} verse you keep asking for`, `${t}, just me and a piano`],
      fans: [`which line from ${t} is yours?`, `replying to your comments about ${t}`],
      bts: ["rehearsal before the show", `making of ${t}`],
      live: [`${t} live, you sang it louder than me`, "from last night's show"],
      studio: [`${t}, straight from the studio`, "one more night in the studio"],
      lyric: [`the line I almost cut from ${t}`],
    };
    const list = bank[kind];
    return list ? list[i % list.length]! : `${t}, for you`;
  }
  const song_ = song ? `“${song}”` : "this song";
  if (moment === "announce") return `${song_} is out in ${days} days. I've worked on it longer than anything else this year and I can't wait for you to hear all of it. Pre-save is in my bio.`;
  if (moment === "release") return `${song_} is yours from today. Thank you to everyone who listened to the pieces I posted along the way. Tell me which line stayed with you.`;
  return `Here's a piece of what I'm working on right now. I sat on it for a long time before showing it, but it feels like the moment. Tell me honestly how it lands for you.`;
}

/**
 * A caption in the artist's voice. For "1-3 words" without a release moment,
 * it reuses the artist's own example captions (their real voice).
 */
export function captionFor(persona: PersonaSheet, kind: Kind, song: string | null, moment: Moment | null, days: number | null, i: number): string {
  const len = persona.voice.captionLength;
  let text: string;
  if (len === "1-3 words" && !moment) {
    const ex = persona.voice.examples.filter((e) => captionLengthOk(e, len).ok);
    text = ex.length ? ex[i % ex.length]! : song ? `${song.toLowerCase()}.` : "curând";
  } else {
    text = isRomanian(persona) ? ro(kind, len, song, moment, days, i) : en(kind, len, song, moment, days, i);
  }
  if (!captionLengthOk(text, len).ok) {
    // Never hand back a caption in the wrong length for this artist.
    if (len === "1-3 words") text = persona.voice.examples.find((e) => captionLengthOk(e, len).ok) ?? text.split(/\s+/).slice(0, 3).join(" ");
    else if (len === "short") text = text.split(/\s+/).slice(0, 20).join(" ");
    else text = `${text} ${isRomanian(persona) ? "Vă las aici povestea întreagă și o să vă mai spun și altele curând." : "Here's the whole story, and there are more to come soon."}`;
  }
  if (lower(persona)) text = text.toLowerCase();
  else if (len === "long") text = text.charAt(0).toUpperCase() + text.slice(1);
  if (persona.voice.emoji === "none" && hasEmoji(text)) text = text.replace(/\p{Extended_Pictographic}️?/gu, "").trim();
  if (persona.voice.emoji === "frequent" && !hasEmoji(text)) text = `${text} ✨`;
  return text;
}

/** 2-3 hashtags: the song, the genre scene, the kind. */
export function hashtagsFor(persona: PersonaSheet, kind: Kind, song: string | null): string[] {
  const slug = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "");
  const tags: string[] = [];
  if (song) tags.push(`#${slug(song)}`);
  const genre = slug(persona.genre);
  if (genre) tags.push(isRomanian(persona) ? `#${genre}romanesc` : `#${genre}`);
  const kindTag: Partial<Record<Kind, string>> = { acoustic: "#acoustic", live: "#livesession", studio: "#studio", outdoors: "#acoustic" };
  if (kindTag[kind] && tags.length < 3) tags.push(kindTag[kind]!);
  return tags;
}

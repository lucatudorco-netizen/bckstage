/**
 * Copy bank of the demo agents: deterministic scripts and captions per kind
 * of content pillar, in the artist's voice (language, caption length, emoji).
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

const KIND_RULES: [Kind, RegExp][] = [
  ["story", /\bstor(y|ies)\b/i],
  ["lyric", /lyric/i],
  ["studio", /studio|snippet|session|beat/i],
  ["fans", /\bfans?\b|talk|comment|q ?& ?a/i],
  ["acoustic", /acoustic|piano|stripped|unplugged/i],
  ["drive", /drive|night ride/i],
  ["road", /road|travel|nature|journey/i],
  ["outdoors", /outdoor|guitar|hill|forest/i],
  ["live", /\blive\b|crew|concert|show|performance|gig/i],
  ["bts", /behind|bts|making|rehearsal/i],
  ["visual", /visual|teaser|cover|artwork|dark/i],
  ["tryout", /tr(y|ies)|short/i],
];

/** Which kind of content a format/pillar is, from its key or name. */
export function kindOf(...names: string[]): Kind {
  const text = names.join(" ").replace(/[_-]+/g, " ");
  return KIND_RULES.find(([, re]) => re.test(text))?.[0] ?? "generic";
}

export type Moment = "announce" | "teaser" | "countdown" | "release" | "sustain";

/** Idea titles per kind. `song` = the release title or null. */
export function ideaTitles(kind: Kind, song: string | null, pillarName: string): string[] {
  const s = song ? `“${song}”` : null;
  const crew = /crew/i.test(pillarName);
  switch (kind) {
    case "studio":
      return s ? [`Studio snippet: the ${song} hook`, `Studio: the second verse of ${s}`] : ["Studio snippet: the new hook", "Studio: an unreleased verse"];
    case "live":
      return crew
        ? [s ? `Crew hears ${s} for the first time` : "Crew hears the new track for the first time", "Live with the crew: the loudest chorus"]
        : [s ? `Live: the chorus of ${s} with the crowd` : "Live: the chorus with the crowd", "Rehearsal: the song that opens the show"];
    case "acoustic":
      return s ? [`Acoustic ${s}: the second verse`, `Full acoustic ${s}, one take`] : ["Acoustic version: the second verse", "Full acoustic version, one take"];
    case "fans":
      return s ? [`Replying to your comments about ${s}`, `Which line from ${s} is yours?`] : ["Replying to your comments", "Which line is yours?"];
    case "bts":
      return [s ? `Rehearsal with the band: ${s}` : "Rehearsal with the band", s ? `Making of ${s}` : "A day in the studio"];
    case "lyric":
      return [s ? `The line I almost cut from ${s}` : "The line I almost cut", "A verse that didn't make it"];
    case "visual":
      return s ? [`Teaser: ${s} cover reveal`, `Dark visual: ${s} countdown`] : ["Dark visual teaser", "Cover detail, slow zoom"];
    case "drive":
      return [s ? `Night drive, ${s} instrumental` : "Night drive, new instrumental"];
    case "road":
      return ["On the road with the guitar", "The landscape a song came from"];
    case "outdoors":
      return [s ? `${s} outdoors, full verse` : "A song outdoors, full verse", "Guitar at sunrise, one take"];
    case "story":
      return s ? [`The story behind ${s}`, `The verse I rewrote in ${s}`] : ["The story behind a song", "The verse I rewrote eleven times"];
    case "tryout":
      return [s ? `One chorus of ${s}, 15 seconds` : "One chorus, 15 seconds"];
    default:
      return [s ? `${pillarName}: ${s}` : pillarName];
  }
}

/** Hook-first script: shot, length, what to film and the first 2 seconds. */
export function scriptFor(kind: Kind, song: string | null, moment: Moment | null, pillarName: string): string {
  const s = song ? `“${song}”` : "the song";
  const end =
    moment === "announce"
      ? " End card: the release date."
      : moment === "countdown"
        ? " End card: “tomorrow”."
        : moment === "release"
          ? " End card: “out now”, link in bio."
          : moment === "teaser"
            ? " End on a hard cut before the chorus."
            : "";
  const base: Record<Kind, string> = {
    studio: `15s, phone on the desk, studio lamp only. First 2 seconds: the hardest hit of ${s}, no intro. One take, no talking. Cut on the beat.`,
    live: `20s filmed from inside the crowd, phone low. First 2 seconds: the loudest second of the chorus with everyone shouting it. No text on screen.`,
    acoustic: `30s at home, warm lamp, one take. First 2 seconds: the first line of ${s}, no intro. End on the last chord.`,
    fans: `Selfie cam, 20s. First 2 seconds: one real comment about ${s} on screen. Answer it in one sentence, then sing the line they quoted.`,
    bts: `25s of phone clips from the rehearsal, natural sound. First 2 seconds: the moment the band locks in on ${s}. No voice-over.`,
    lyric: `10s, still shot with the line on screen. First 2 seconds: the line sung as the text appears.`,
    visual: `6-8s, static artwork with a slow push-in. First 2 seconds: the darkest frame and the first note of ${s}.`,
    road: `20s from the road: the landscape through the window, then the guitar case on the back seat. First 2 seconds: the widest shot of the road. ${s} plays underneath.`,
    drive: `12s from the passenger seat at night, city lights, no face. First 2 seconds: the beat of ${s} drops as the car pulls out. Instrumental only.`,
    outdoors: `60s outdoors with the guitar, wide shot then close. First 2 seconds: the first chord with the landscape behind you. Play the first verse and chorus of ${s}.`,
    story: `60-75s sitting outside with the guitar. First 2 seconds: the first sentence of the story behind ${s}. Tell it in three or four sentences, then play the first verse.`,
    tryout: `15s, vertical, close on the guitar. First 2 seconds: the hook line of ${s}.`,
    generic: `20s of ${pillarName.toLowerCase()}. First 2 seconds: the strongest moment, no intro. One take.`,
  };
  return base[kind] + end;
}

const isRomanian = (persona: PersonaSheet) => /romanian|română|romana/i.test(persona.voice.language);
const lower = (persona: PersonaSheet) => /lowercase/i.test(persona.voice.language);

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

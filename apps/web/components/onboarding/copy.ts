import type { DemoPersona, PublishPlatform } from "@bckstage/core/contracts";

/**
 * Copy for welcome, auth and onboarding. Screen names are not final (plan/07 §1).
 * Lives here because lib/copy.ts is outside this group's files; move it there when it exists.
 */
export const welcomeCopy = {
  title: "Backstage",
  pitch: "Un manager de marketing care îți știe muzica, cifrele și stilul.",
  start: "Începe",
  demo: "Încearcă demo-ul",
  login: "Am deja cont",
};

export const demoChoices: { id: DemoPersona; label: string; sub: string }[] = [
  { id: "trap", label: "Artist trap", sub: "Underground, lansare în 3 săptămâni" },
  { id: "pop", label: "Artistă pop", sub: "Single lansat acum 10 zile, încă crește" },
  { id: "folk", label: "Artist folk", sub: "Concert la Cluj în 2 săptămâni" },
  { id: "label", label: "Casă de discuri", sub: "8 artiști" },
];

export const demoCopy = {
  title: "Încearcă demo-ul",
  body: "Alege un profil. Totul e simulat și nu se postează nimic.",
  failed: "Demo-ul nu s-a deschis. Verifică internetul și alege din nou.",
};

export const authCopy = {
  signupTitle: "Fă-ți cont",
  signupSub: "Durează un minut.",
  signupAction: "Creează contul",
  loginTitle: "Bine ai revenit",
  loginSub: "Intră ca să vezi planul de azi.",
  loginHint: "Email nou? Îți facem cont. Minim 8 caractere.",
  loginAction: "Intră",
  name: "Numele de artist",
  email: "Email",
  password: "Parolă",
  passwordHint: "Minim 8 caractere",
  haveAccount: "Ai deja cont?",
  noAccount: "Ești nou?",
  orDemo: "Doar te uiți? Încearcă demo-ul",
  unavailable: "Conturile nu sunt deschise încă. Între timp, încearcă demo-ul.",
  offline: "Nu ai internet sau serverul nu răspunde. Încearcă din nou.",
};

export const inviteCopy = {
  title: "Casa ta de discuri te-a invitat",
  titleNamed: (label: string) => `${label} te-a invitat`,
  body: "Vor vedea statisticile și planul tău, dar nu pot posta și nu pot schimba nimic.",
  join: "Intră",
  login: "Am deja cont",
  deadTitle: "Invitația nu merge",
  dead: {
    missing: "Linkul e greșit sau a fost anulat. Cere unul nou.",
    accepted: "Linkul a fost deja folosit. Dacă ai fost tu, intră în cont.",
    expired: "Linkul a expirat. Cere unul nou.",
    canceled: "Invitația a fost anulată. Cere una nouă.",
    full: "Casa de discuri nu mai are locuri libere. Cere-le să elibereze unul, apoi deschide din nou linkul.",
  },
  deadAction: "Mergi la Backstage",
  acceptFailed: (message: string) => `Ai intrat, dar nu te-am putut adăuga la casa de discuri. ${message}`,
};

export const socialPlatforms: { id: PublishPlatform; label: string; reads: string }[] = [
  { id: "tiktok", label: "TikTok", reads: "Postări, vizualizări, urmăritori" },
  { id: "instagram", label: "Instagram", reads: "Reels, postări, urmăritori" },
  { id: "youtube", label: "YouTube", reads: "Clipuri, Shorts, abonați" },
];

export const connectCopy = {
  title: "Conectează-ți conturile",
  sub: "Ca să vedem ce postezi și ce merge.",
  connect: "Conectează",
  connected: "Conectat",
  pending: "În curs",
  orHandle: "Sau adaugă @numele",
  manual: (handle: string) => `@${handle}, doar postări publice`,
  spotify: "Spotify",
  spotifySub: "Linkul profilului de artist",
  spotifyAdded: "Profil de artist adăugat",
  addLink: "Adaugă link",
  trust: "Nu se postează nimic până nu aprobi tu.",
  continue: "Continuă",
  skip: "Mai târziu",
  handleSheetTitle: (platform: string) => `Numele tău pe ${platform}`,
  handleSheetBody: "Citim doar postările publice. Ca să postezi din Backstage, conectează contul mai târziu.",
  handleSave: "Salvează",
  spotifySheetTitle: "Linkul tău de artist Spotify",
  spotifySheetBody: "În Spotify, deschide pagina ta de artist, apasă ··· apoi Distribuie, Copiază linkul.",
  spotifyInvalid: "Nu pare un link de artist Spotify. Trebuie să conțină open.spotify.com/artist/.",
  spotifySave: "Salvează",
  savedToast: (what: string) => `${what} salvat`,
  connectedToast: (platform: string) => `${platform} conectat`,
  pendingToast: (platform: string) => `${platform} încă se conectează. Îl preluăm când e gata.`,
};

export const analyzingCopy = {
  title: "Te cunoaștem",
  queued: "La coadă. Poți ieși de aici, merge și fără tine.",
  running: "Durează cam un minut.",
  needsInput: "Mai avem nevoie de câteva răspunsuri de la tine.",
  done: "Profilul tău de artist e gata.",
  failed: "Analiza s-a oprit.",
  noJob: "Nu rulează nimic încă.",
  missingJob: "Nu găsim analiza. Pornește-o din nou.",
  start: "Pornește analiza",
  retry: "Încearcă din nou",
  whileYouWait: "Până atunci, spune-ne câte ceva despre tine.",
  lastStep: "Un ultim pas: spune-ne câte ceva despre tine.",
  answer: (n: number) => `Răspunde la ${n} întrebări`,
  answered: "Răspunsuri salvate. Terminăm profilul în fundal.",
  seeRider: "Vezi profilul",
  goToday: "Mergi la Azi",
};

export const riderCopy = {
  title: "Profilul tău de artist",
  sub: "Șterge orice nu ți se potrivește.",
  updating: "Adăugăm răspunsurile tale…",
  who: "Cine ești",
  pillars: "Ce postezi",
  pillarsFoot: "Procent din total.",
  never: "Nu face niciodată",
  neverFoot: "Nu le propunem niciodată.",
  neverAdd: "Adaugă ceva ce n-ai face",
  neverAddTitle: "Ceva ce n-ai face niciodată",
  neverAddPlaceholder: "ex. Clipuri de reacție",
  neverAddSave: "Adaugă",
  neverRemoved: (item: string) => `Am scos „${item}”`,
  neverFrom: { artist: "Ai zis tu", data: "Din postările tale", rejections: "Din ce ai respins" } as const,
  voice: "Vocea ta",
  captions: "Caption-uri",
  emoji: "Emoji",
  language: "Limbă",
  examples: "Caption-uri scrise de tine",
  topPosts: "Cele mai bune postări",
  bestTimes: "Când să postezi",
  audience: "Publicul tău",
  mainPlatform: "Platforma principală",
  topCities: "Orașe de top",
  similar: "Artiști ca tine",
  selfVsData: "Ce spui vs. ce postezi",
  selfVsDataFoot: "Planificăm după postări.",
  youSay: "Tu spui",
  youPost: "Postările spun",
  gaps: "Date lipsă",
  gapsFoot: "Le lăsăm goale, nu ghicim.",
  noGaps: "Nu lipsește nimic.",
  emptyTitle: "Profilul tău încă se scrie",
  emptyBody: "Apare aici când se termină analiza.",
  emptyAction: "Vezi progresul",
  goToday: "Mergi la Azi",
  sourceDemo: "Date simulate",
  sourceReal: (v: number | null) => (v ? `Din postările tale, versiunea ${v}` : "Din postările tale"),
  saveFailed: "Modificarea nu s-a salvat. Încearcă din nou.",
};

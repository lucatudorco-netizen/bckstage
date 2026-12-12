import type { DemoPersona, PublishPlatform } from "@bckstage/core/contracts";

/**
 * Copy for welcome, auth and onboarding. Screen names are not final (plan/07 §1).
 * Lives here because lib/copy.ts is outside this group's files; move it there when it exists.
 */
export const welcomeCopy = {
  title: "Backstage",
  pitch: "A marketing manager that knows your music, your numbers and how you like to show up.",
  start: "Get started",
  demo: "Try the demo",
  login: "I already have an account",
};

export const demoChoices: { id: DemoPersona; label: string; sub: string }[] = [
  { id: "trap", label: "Trap artist", sub: "Underground, release in 3 weeks" },
  { id: "pop", label: "Pop artist", sub: "Single out 10 days ago, still growing" },
  { id: "folk", label: "Folk artist", sub: "Concert in Cluj in 2 weeks" },
  { id: "label", label: "Record label", sub: "Roster of 8 artists" },
];

export const demoCopy = {
  title: "Try the demo",
  body: "Pick a profile. Everything in it is simulated, and nothing gets posted.",
  failed: "The demo didn't open. Check your connection and pick again.",
};

export const authCopy = {
  signupTitle: "Create your account",
  signupSub: "It takes a minute. Then we look at what you already post.",
  signupAction: "Create account",
  loginTitle: "Welcome back",
  loginSub: "Log in to see today's plan. New here? Just pick an email and a password.",
  loginHint: "New email? We create your account. At least 8 characters.",
  loginAction: "Log in",
  name: "Artist name",
  email: "Email",
  password: "Password",
  passwordHint: "At least 8 characters",
  haveAccount: "Already have an account?",
  noAccount: "New to Backstage?",
  orDemo: "Just looking? Try the demo",
  unavailable: "Accounts aren't open yet. Try the demo to look around in the meantime.",
  offline: "You're offline or the server can't be reached. Try again.",
};

export const inviteCopy = {
  title: "Your label invited you",
  titleNamed: (label: string) => `${label} invited you`,
  body: "Join to share your stats and posting calendar with your label. They can see your plan, but they can't post for you or change it.",
  join: "Join",
  login: "I already have an account",
  deadTitle: "This invite doesn't work",
  dead: {
    missing: "The link is wrong or was canceled. Ask your label to send a new one.",
    accepted: "Someone already used this link. If it was you, log in.",
    expired: "This link has expired. Ask your label to send a new one.",
    canceled: "Your label canceled this invite. Ask them to send a new one.",
    full: "Your label has no free seats right now. Ask them to free one up, then open the link again.",
  },
  deadAction: "Go to Backstage",
  acceptFailed: (message: string) => `You're in, but we couldn't join the label. ${message}`,
};

export const socialPlatforms: { id: PublishPlatform; label: string; reads: string }[] = [
  { id: "tiktok", label: "TikTok", reads: "Posts, views, followers" },
  { id: "instagram", label: "Instagram", reads: "Reels, posts, followers" },
  { id: "youtube", label: "YouTube", reads: "Videos, Shorts, subscribers" },
];

export const connectCopy = {
  title: "Connect your accounts",
  sub: "So we can learn what you post and what works for you.",
  connect: "Connect",
  connected: "Connected",
  pending: "Pending",
  orHandle: "Or add your @handle",
  manual: (handle: string) => `@${handle}, public posts only`,
  spotify: "Spotify",
  spotifySub: "Your artist profile link",
  spotifyAdded: "Artist profile added",
  addLink: "Add link",
  trust: "We read your public posts and numbers. Nothing gets posted until you approve it.",
  continue: "Continue",
  skip: "Skip for now",
  handleSheetTitle: (platform: string) => `Your ${platform} handle`,
  handleSheetBody: "We'll read your public posts and numbers. Connect the account later if you want to publish from Backstage.",
  handleSave: "Save handle",
  spotifySheetTitle: "Your Spotify artist link",
  spotifySheetBody: "In Spotify, open your artist page, tap ··· then Share, Copy link. We only use it to know which artist you are.",
  spotifyInvalid: "That doesn't look like a Spotify artist link. It should contain open.spotify.com/artist/.",
  spotifySave: "Save link",
  savedToast: (what: string) => `${what} saved`,
  connectedToast: (platform: string) => `${platform} connected`,
  pendingToast: (platform: string) => `${platform} is still connecting. We'll pick it up when it's done.`,
};

export const analyzingCopy = {
  title: "Getting to know you",
  queued: "In line to start. You can leave this screen; it keeps going without you.",
  running: "This takes about a minute.",
  needsInput: "We need a few answers from you before we can finish.",
  done: "Your rider is ready.",
  failed: "The analysis stopped.",
  noJob: "Nothing is running yet. Start the analysis to build your rider.",
  missingJob: "We couldn't find that analysis. Start it again; it only reads your posts.",
  start: "Start the analysis",
  retry: "Try again",
  whileYouWait: "While you wait, tell us a bit about you.",
  lastStep: "One last step: tell us a bit about you.",
  answer: (n: number) => `Answer ${n} quick questions`,
  answered: "Answers saved. We'll finish your rider in the background.",
  seeRider: "See your rider",
  goToday: "Go to Today",
};

export const riderCopy = {
  title: "Your rider",
  sub: "Built from your posts and your answers. Remove anything that isn't you.",
  updating: "Adding your answers…",
  who: "Who you are",
  pillars: "What you post",
  pillarsFoot: "Share of your posts, with the posts each one is based on.",
  never: "Never does",
  neverFoot: "We never suggest these. The critic rejects any post that does them.",
  neverAdd: "Add something you'd never do",
  neverAddTitle: "Something you'd never do",
  neverAddPlaceholder: "e.g. Reaction videos",
  neverAddSave: "Add to never does",
  neverRemoved: (item: string) => `Removed "${item}"`,
  neverFrom: { artist: "You said so", data: "From your posts", rejections: "From your rejections" } as const,
  voice: "Your voice",
  captions: "Captions",
  emoji: "Emoji",
  language: "Language",
  examples: "Captions you've written",
  topPosts: "Your best posts",
  bestTimes: "When to post",
  audience: "Your audience",
  mainPlatform: "Main platform",
  topCities: "Top cities",
  similar: "Artists like you",
  selfVsData: "You say vs. you post",
  selfVsDataFoot: "Where your answers and your posts disagree. We plan from the posts.",
  youSay: "You say",
  youPost: "Your posts say",
  gaps: "Missing data",
  gapsFoot: "We leave these blank instead of guessing. Each fix makes your plan more accurate.",
  noGaps: "Nothing missing. We can see everything we need.",
  emptyTitle: "Your rider is still being written",
  emptyBody: "We'll put it here once the analysis finishes.",
  emptyAction: "Check progress",
  goToday: "Go to Today",
  sourceDemo: "Simulated data",
  sourceReal: (v: number | null) => (v ? `From your posts, version ${v}` : "From your posts"),
  saveFailed: "That change didn't save. Try again.",
};

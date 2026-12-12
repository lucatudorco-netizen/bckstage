import type {
  DataRef,
  MascotMessage,
  OnboardingAnswers,
  PersonaSheet,
  Platform,
  PlannedPostStatus,
  PublishPlatform,
  Recommendation,
} from "../contracts";
import type { FormatStat } from "../rules/stats";

export type DemoArtistKey = "trap" | "pop" | "folk";

export type PillarFixture = {
  key: string;
  name: string;
  platforms: Platform[];
  /** Relative frequency among the artist's posts. */
  weight: number;
  /** Typical views vs the artist's median on that platform. */
  multiplier: number;
  captions: string[];
  sounds?: string[];
};

export type MetricSeriesFixture = {
  platform: Platform;
  metric: string;
  subject?: string;
  /** Value today. */
  today: number;
  /** Average daily growth, as a fraction (0.004 = +0.4%/day). */
  dailyGrowth: number;
  /** Optional custom curve: value `daysAgo` days before today, or null for "no data yet". */
  curve?: (daysAgo: number) => number | null;
};

export type GeneratedPost = {
  id: string;
  key: string;
  index: number;
  platform: Platform;
  format: string;
  caption: string;
  postedAt: Date;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  sound: string | null;
  url: string;
};

export type FixtureContext = {
  today: string;
  artistId: string;
  releaseId: string;
  releaseDate: string;
  goalId: string;
  posts: GeneratedPost[];
  stats: FormatStat[];
  /** Median multiple of a pillar vs the artist's median, e.g. 2.1. */
  multiple: (pillarKey: string) => number;
  /** Share of posts in a pillar, 0..1. */
  share: (pillarKey: string) => number;
  /** Top N posts by views, optionally within one pillar. */
  top: (n: number, pillarKey?: string) => GeneratedPost[];
  postRef: (post: GeneratedPost, label?: string) => DataRef;
  pillarRefs: (pillarKey: string, n?: number) => DataRef[];
  metricRef: (metric: string, label: string, subject?: string) => DataRef;
  releaseRef: (label: string) => DataRef;
  /** "2,1×" */
  x: (value: number) => string;
  /** "de 2,1 ori mai multe vizualizări ca de obicei" for a pillar. */
  vs: (pillarKey: string) => string;
  /** Latest value and change vs 7 days ago, computed from the fixture's own series. */
  growth: (metric: string, subject?: string) => { today: number; weekAgo: number | null; change: number | null };
  /** "+18%" / "−4%" (Romanian text around it is the fixture's job) */
  pct: (change: number | null) => string;
  /** "52.4K" */
  short: (n: number) => string;
};

export type PlannedIdea = {
  /** Days from today (0 = today, negative = past). */
  offset: number;
  time: string;
  platforms: PublishPlatform[];
  format: string;
  title: string;
  script: string;
  caption: string;
  hashtags: string[];
  why: string;
  refs: DataRef[];
  status: PlannedPostStatus;
};

export type ArtistFixture = {
  key: DemoArtistKey;
  name: string;
  genre: string;
  city: string;
  country: string;
  handles: Partial<Record<Platform, string>>;
  spotifyArtistId: string;
  postCount: number;
  /** Posts are spread over this many days before today. */
  spanDays: number;
  /** Median views per platform. */
  baseViews: Partial<Record<Platform, number>>;
  /** Posting slots (weekday 0 = Monday) the generator cycles through. */
  slots: { weekday: number; time: string }[];
  pillars: PillarFixture[];
  /** Post indices that went over the typical range (×2.5). */
  hits: number[];
  metrics: MetricSeriesFixture[];
  release: { title: string; type: "single" | "ep" | "album"; offset: number };
  goal: { title: string; metric: string; target: number; subject?: string; deadlineOffset: number };
  answers: (ctx: FixtureContext) => OnboardingAnswers;
  persona: (ctx: FixtureContext) => PersonaSheet;
  planned: (ctx: FixtureContext) => PlannedIdea[];
  keyMoments: (ctx: FixtureContext) => { offset: number; title: string; description: string }[];
  /** Live dates; each becomes a `shows` row plus its calendar key moment. */
  shows?: { offset: number; city: string; venue?: string; ticketUrl?: string }[];
  daily: (ctx: FixtureContext) => { mascotMessage: MascotMessage; recommendations: Recommendation[] };
  preferences: { kind: "rejected_format" | "liked_format" | "note"; value: string; learnedFrom: number }[];
};

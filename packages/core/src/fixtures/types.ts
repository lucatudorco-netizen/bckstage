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
  weight: number;
  multiplier: number;
  captions: string[];
  sounds?: string[];
};

export type MetricSeriesFixture = {
  platform: Platform;
  metric: string;
  subject?: string;
  today: number;
  dailyGrowth: number;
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
  multiple: (pillarKey: string) => number;
  share: (pillarKey: string) => number;
  top: (n: number, pillarKey?: string) => GeneratedPost[];
  postRef: (post: GeneratedPost, label?: string) => DataRef;
  pillarRefs: (pillarKey: string, n?: number) => DataRef[];
  metricRef: (metric: string, label: string, subject?: string) => DataRef;
  releaseRef: (label: string) => DataRef;
  x: (value: number) => string;
  vs: (pillarKey: string) => string;
  growth: (metric: string, subject?: string) => { today: number; weekAgo: number | null; change: number | null };
  pct: (change: number | null) => string;
  short: (n: number) => string;
};

export type PlannedIdea = {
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
  spanDays: number;
  baseViews: Partial<Record<Platform, number>>;
  slots: { weekday: number; time: string }[];
  pillars: PillarFixture[];
  hits: number[];
  metrics: MetricSeriesFixture[];
  release: { title: string; type: "single" | "ep" | "album"; offset: number };
  goal: { title: string; metric: string; target: number; subject?: string; deadlineOffset: number };
  answers: (ctx: FixtureContext) => OnboardingAnswers;
  persona: (ctx: FixtureContext) => PersonaSheet;
  planned: (ctx: FixtureContext) => PlannedIdea[];
  keyMoments: (ctx: FixtureContext) => { offset: number; title: string; description: string }[];
  shows?: { offset: number; city: string; venue?: string; ticketUrl?: string }[];
  daily: (ctx: FixtureContext) => { mascotMessage: MascotMessage; recommendations: Recommendation[] };
  preferences: { kind: "rejected_format" | "liked_format" | "note"; value: string; learnedFrom: number }[];
};

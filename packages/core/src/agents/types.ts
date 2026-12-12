/**
 * Inputs of the AI agents (plan/03-agenti-ai.md). Outputs are the contract
 * schemas in contracts/agents.ts. Every agent has a live implementation
 * (Claude, only when isLive("anthropic")) and a deterministic demo one.
 * The job handlers in pipelines/ only see these functions.
 */
import type {
  CaptionOutput,
  CriticVerdict,
  DailyInsightsOutput,
  DataRef,
  IdeaPool,
  OnboardingAnswers,
  PersonaDraft,
  PersonaSheet,
  PlannedPostDraft,
  PlannerOutput,
  Source,
  TimelineBrief,
} from "../contracts";
import type { FormatStat } from "../rules/stats";

/** Logged with every call in agent_runs. */
export type AgentCtx = { artistId: string | null; timelineId?: string | null };

/** Numbers computed in code before any agent sees them (rules/stats.ts). */
export type ArtistStats = {
  artist: { id: string; name: string; genre: string; city: string | null; isDemo: boolean; demoKey: string | null };
  posts: {
    id: string;
    platform: string;
    format: string | null;
    caption: string;
    postedAt: string;
    views: number | null;
    likes: number | null;
    comments: number | null;
    shares: number | null;
    sound: string | null;
    /** Views ÷ the artist's median on that platform. */
    multiple: number | null;
    /** Where the numbers came from and when (copied onto data refs, not sent as a claim). */
    source?: Source;
    capturedAt?: string;
  }[];
  formats: FormatStat[];
  postsPerWeek: number;
  /** Best weekday+hour per platform, from the posts' own performance. */
  bestSlots: { platform: string; day: string; hour: string; postIds: string[] }[];
  metrics: { platform: string; metric: string; subject: string | null; value: number; delta7d: number | null; source: string; capturedAt: string }[];
  /** What we couldn't read (e.g. "Instagram reach"), so agents say so instead of guessing. */
  missing: string[];
};

export type TimelineInput = {
  type: string;
  goal: string;
  periodStart: string;
  periodEnd: string;
  postsCount: number;
  release: { title: string; date: string } | null;
};

export type CalendarContext = {
  today: string;
  /** Release deadlines and key moments already on the calendar (rules/). */
  fixed: {
    date: string;
    kind: "deadline" | "key_moment";
    title: string;
    /** Optional (additive): what the planner cites for this moment, e.g. the release ref. */
    ref?: DataRef;
  }[];
  /** Posts already planned in the period (don't double-book these days). */
  taken: { date: string; title: string }[];
};

/** Clarifying question asked right after the brief (max 2, humanized in rules/humanQuestions.ts). */
export type BriefQuestion = { question: string; options: string[] | null };

export type PreferenceInput = { kind: string; value: string; learnedFrom: number };

export type TrendInput = { id: string; platform: string; kind: string; name: string; genre: string | null; growth: number | null };

export interface AgentApi {
  /** Agent 1, onboarding: draft rider from posts + stats (+ optional image paths). */
  draftPersona(ctx: AgentCtx, input: { stats: ArtistStats; imagePaths?: string[] }): Promise<PersonaDraft>;
  /** Agent 2, onboarding: final rider from the draft + the artist's answers (selfVsData, neverDoes). */
  finalizePersona(ctx: AgentCtx, input: { draft: PersonaDraft; answers: OnboardingAnswers | null; stats: ArtistStats }): Promise<PersonaSheet>;
  /** Agent 2, timeline step 1: the brief. */
  brief(
    ctx: AgentCtx,
    input: { persona: PersonaSheet; timeline: TimelineInput; answers: Record<string, string>; preferences: PreferenceInput[] },
  ): Promise<TimelineBrief & { questions?: BriefQuestion[] }>;
  /** Agent 1, timeline step 2: ideas only from formats the artist already does (+ fitting trends). */
  ideaPool(ctx: AgentCtx, input: { persona: PersonaSheet; brief: TimelineBrief; stats: ArtistStats; trends: TrendInput[]; preferences: PreferenceInput[] }): Promise<IdeaPool>;
  /**
   * Agent 3: places posts on dates; may return questions (→ needs_input).
   * `feedback` = critic rejections to fix: then it returns only the replacement
   * posts, one per feedback item in the same order, and no questions.
   */
  plan(
    ctx: AgentCtx,
    input: {
      persona: PersonaSheet;
      brief: TimelineBrief;
      ideas: IdeaPool;
      calendar: CalendarContext;
      answers: Record<string, string>;
      feedback?: { post: PlannedPostDraft; reason: string; fix: string | null }[];
      /** True once questions were answered: don't ask again. */
      noMoreQuestions?: boolean;
    },
  ): Promise<PlannerOutput>;
  /** Critic: approve/reject each post against the persona, neverDoes and preferences. */
  critique(ctx: AgentCtx, input: { persona: PersonaSheet; preferences: PreferenceInput[]; posts: PlannedPostDraft[] }): Promise<CriticVerdict>;
  /** Agent 3, caption mode: caption + hashtags from the post and video keyframes (jpg paths). */
  caption(
    ctx: AgentCtx,
    input: { persona: PersonaSheet; post: { title: string; script: string; format: string; platforms: string[]; caption: string }; framePaths: string[] },
  ): Promise<CaptionOutput>;
  /** Critic on a caption: same rules, one verdict (postIndex 0). */
  critiqueCaption(ctx: AgentCtx, input: { persona: PersonaSheet; caption: CaptionOutput }): Promise<CriticVerdict>;
  /** analytics.daily: mascot message + recommendation, always citing dataRefs. */
  dailyInsights(
    ctx: AgentCtx,
    input: {
      persona: PersonaSheet | null;
      stats: ArtistStats;
      today: string;
      /** Content posts only: deadlines and key moments are never passed as posts. */
      todayPost: { id: string; title: string; format: string; status: string } | null;
      /** Content posts only (kind "content"). */
      missedYesterday: { id: string; title: string } | null;
      nextDeadline: { date: string; title: string } | null;
      goal: { title: string; target: number; current: number | null } | null;
      trends: TrendInput[];
      refs: DataRef[];
    },
  ): Promise<DailyInsightsOutput>;
  /** Cover generator: 4 image prompts from the persona's aesthetic + the release + mood words. */
  coverPrompts(ctx: AgentCtx, input: { persona: PersonaSheet | null; release: { title: string }; mood: string[] }): Promise<{ prompts: string[] }>;
}

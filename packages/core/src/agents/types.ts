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
  VideoCard,
  TimelineBrief,
} from "../contracts";
import type { FormatStat } from "../rules/stats";

export type AgentCtx = { artistId: string | null; timelineId?: string | null };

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
    videoCard?: VideoCard | null;
    multiple: number | null;
    source?: Source;
    capturedAt?: string;
  }[];
  formats: FormatStat[];
  postsPerWeek: number;
  bestSlots: { platform: string; day: string; hour: string; postIds: string[] }[];
  metrics: { platform: string; metric: string; subject: string | null; value: number; delta7d: number | null; source: string; capturedAt: string }[];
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
  fixed: {
    date: string;
    kind: "deadline" | "key_moment";
    title: string;
    ref?: DataRef;
  }[];
  taken: { date: string; title: string }[];
};

export type BriefQuestion = { question: string; options: string[] | null };

export type PreferenceInput = { kind: string; value: string; learnedFrom: number };

export type TrendInput = { id: string; platform: string; kind: string; name: string; genre: string | null; growth: number | null };

export interface AgentApi {
  draftPersona(ctx: AgentCtx, input: { stats: ArtistStats; imagePaths?: string[] }): Promise<PersonaDraft>;
  finalizePersona(ctx: AgentCtx, input: { draft: PersonaDraft; answers: OnboardingAnswers | null; stats: ArtistStats }): Promise<PersonaSheet>;
  brief(
    ctx: AgentCtx,
    input: { persona: PersonaSheet; timeline: TimelineInput; answers: Record<string, string>; preferences: PreferenceInput[]; postEvidence?: string },
  ): Promise<TimelineBrief & { questions?: BriefQuestion[] }>;
  ideaPool(ctx: AgentCtx, input: { persona: PersonaSheet; brief: TimelineBrief; stats: ArtistStats; trends: TrendInput[]; preferences: PreferenceInput[] }): Promise<IdeaPool>;
  plan(
    ctx: AgentCtx,
    input: {
      persona: PersonaSheet;
      brief: TimelineBrief;
      ideas: IdeaPool;
      calendar: CalendarContext;
      answers: Record<string, string>;
      feedback?: { post: PlannedPostDraft; reason: string; fix: string | null }[];
      noMoreQuestions?: boolean;
      postEvidence?: string;
    },
  ): Promise<PlannerOutput>;
  critique(ctx: AgentCtx, input: { persona: PersonaSheet; preferences: PreferenceInput[]; posts: PlannedPostDraft[]; postEvidence?: string }): Promise<CriticVerdict>;
  caption(
    ctx: AgentCtx,
    input: { persona: PersonaSheet; post: { title: string; script: string; format: string; platforms: string[]; caption: string }; framePaths: string[] },
  ): Promise<CaptionOutput>;
  critiqueCaption(ctx: AgentCtx, input: { persona: PersonaSheet; caption: CaptionOutput }): Promise<CriticVerdict>;
  dailyInsights(
    ctx: AgentCtx,
    input: {
      persona: PersonaSheet | null;
      stats: ArtistStats;
      today: string;
      todayPost: { id: string; title: string; format: string; status: string } | null;
      missedYesterday: { id: string; title: string } | null;
      nextDeadline: { date: string; title: string } | null;
      goal: { title: string; target: number; current: number | null } | null;
      /** A plan waiting for the artist's review: the mascot sends her there first. */
      reviewPlan?: { timelineId: string; pending: number; focus: string | null } | null;
      trends: TrendInput[];
      refs: DataRef[];
    },
  ): Promise<DailyInsightsOutput>;
}

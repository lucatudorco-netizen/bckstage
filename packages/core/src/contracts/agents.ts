import { z } from "zod";
import { DataRef } from "./common";

/**
 * Output schemas of the three Claude agents (plan/03-agenti-ai.md).
 * They are used with `messages.parse` + `zodOutputFormat`, so keep them to plain
 * objects, arrays, enums, strings and numbers (no regex or numeric bounds).
 */

// ---------- Persona ("Your rider" in the UI) ----------

export const CareerStage = z.enum(["emerging", "developing", "established"]);
export const CaptionLength = z.enum(["1-3 words", "short", "long"]);
export const EmojiUse = z.enum(["none", "rare", "frequent"]);

export const ContentPillar = z.object({
  name: z.string().describe("What the artist usually posts, e.g. 'Studio snippets'"),
  share: z.number().describe("Share of their posts, 0..1"),
  evidence: z.array(DataRef),
});

export const NeverDoes = z.object({
  item: z.string(),
  reason: z.string(),
  from: z.enum(["artist", "data", "rejections"]),
});

export const DataGap = z.object({
  what: z.string().describe("e.g. 'TikTok views'"),
  impact: z.string(),
  fix: z.string().describe("What the artist can do, e.g. 'Connect TikTok'"),
});
export type DataGap = z.infer<typeof DataGap>;

export const PersonaSheet = z.object({
  who: z.string().describe("2-3 sentences: who the artist is"),
  genre: z.string(),
  scene: z.string(),
  careerStage: CareerStage,
  contentPillars: z.array(ContentPillar),
  neverDoes: z.array(NeverDoes),
  voice: z.object({
    tone: z.string(),
    captionLength: CaptionLength,
    language: z.string(),
    emoji: EmojiUse,
    examples: z.array(z.string()),
  }),
  topPosts: z.array(z.object({ postId: z.string(), why: z.string() })),
  bestTimes: z.array(
    z.object({ platform: z.string(), day: z.string(), hour: z.string(), evidence: z.array(DataRef) }),
  ),
  audience: z.object({ topCities: z.array(z.string()), mainPlatform: z.string() }),
  similarArtists: z.array(z.object({ name: z.string(), why: z.string() })),
  selfVsData: z
    .array(z.object({ claim: z.string(), reality: z.string() }))
    .describe("Where what the artist says differs from what they post"),
  dataGaps: z.array(DataGap),
});
export type PersonaSheet = z.infer<typeof PersonaSheet>;

/** Agent 1's onboarding draft: everything except what depends on the artist's answers. */
export const PersonaDraft = PersonaSheet.omit({ selfVsData: true });
export type PersonaDraft = z.infer<typeof PersonaDraft>;

// ---------- Timeline pipeline: assistant → analyst → planner → critic ----------

export const TimelineBrief = z.object({
  goal: z.string(),
  deadline: z.string().describe("YYYY-MM-DD"),
  type: z.string(),
  period: z.object({ start: z.string(), end: z.string() }),
  postsCount: z.number(),
  release: z.object({ title: z.string(), date: z.string() }).nullable(),
  constraints: z.array(z.string()),
  openQuestions: z.array(z.string()),
});
export type TimelineBrief = z.infer<typeof TimelineBrief>;

export const IdeaPool = z.object({
  ideas: z.array(
    z.object({
      title: z.string(),
      format: z.string(),
      platform: z.string(),
      rationale: z.string(),
      fitsPersonaBecause: z.string(),
      evidence: z.array(DataRef),
      source: z.enum(["artist_history", "similar_artist", "trend"]),
    }),
  ),
  excluded: z.array(z.object({ title: z.string(), reason: z.string() })),
});
export type IdeaPool = z.infer<typeof IdeaPool>;

export const PlannedPostDraft = z.object({
  date: z.string().describe("YYYY-MM-DD"),
  time: z.string().describe("HH:MM, 24h, artist's local time"),
  platforms: z.array(z.string()),
  format: z.string(),
  title: z.string(),
  script: z.string().describe("Shot, length, what to film and the first-2-seconds hook"),
  caption: z.string(),
  hashtags: z.array(z.string()),
  why: z.string(),
  dataRefs: z.array(DataRef),
  servesGoal: z.string(),
});
export type PlannedPostDraft = z.infer<typeof PlannedPostDraft>;

export const PlannerOutput = z.object({
  posts: z.array(PlannedPostDraft),
  /** Non-empty → the pipeline pauses in `needs_input` and the UI shows a pop-up. */
  questions: z.array(z.object({ question: z.string(), options: z.array(z.string()).nullable() })),
});
export type PlannerOutput = z.infer<typeof PlannerOutput>;

export const CriticVerdict = z.object({
  verdicts: z.array(
    z.object({
      postIndex: z.number(),
      verdict: z.enum(["approve", "reject"]),
      reason: z.string(),
      violated: z.string().nullable(),
      fix: z.string().nullable(),
    }),
  ),
});
export type CriticVerdict = z.infer<typeof CriticVerdict>;

/** Caption mode of the planner (after an upload). */
export const CaptionOutput = z.object({
  caption: z.string(),
  hashtags: z.array(z.string()),
});
export type CaptionOutput = z.infer<typeof CaptionOutput>;

// ---------- Daily recommendation and mascot (analytics.daily) ----------

export const Recommendation = z.object({
  title: z.string().describe("e.g. \"Don't drop 'Neon' yet\""),
  body: z.string(),
  why: z.string(),
  /** Every recommendation cites the artist's own data (non-negotiable 3). */
  dataRefs: z.array(DataRef).min(1),
  action: z.object({ label: z.string(), deepLink: z.string() }).nullable(),
});
export type Recommendation = z.infer<typeof Recommendation>;

/** Poses of the mascot (the speaker, no name). plan/07-track-a.md §5. */
export const MascotPose = z.enum(["idle", "nudge", "hype", "worried", "thinking", "sleeping", "welcome"]);
export type MascotPose = z.infer<typeof MascotPose>;

export const MascotMessage = z.object({
  text: z.string().describe("Calm tour-manager voice, short, next step + why"),
  pose: MascotPose,
  deepLink: z.string().nullable(),
  /** Set when the text quotes a number. */
  dataRefs: z.array(DataRef).optional(),
});
export type MascotMessage = z.infer<typeof MascotMessage>;

export const DailyInsightsOutput = z.object({
  mascotMessage: MascotMessage,
  recommendations: z.array(Recommendation),
});
export type DailyInsightsOutput = z.infer<typeof DailyInsightsOutput>;


// ---------- Post format classifier (batched, cheap) ----------

/** Format keys we store on posts (same keys as the demo fixtures). Descriptions: rules/postFormat.ts. */
export const PostFormatKey = z.enum([
  "music_video",
  "release_promo",
  "studio_snippet",
  "live_crew",
  "concert",
  "acoustic",
  "lyric",
  "bts",
  "song_story",
  "fan_talk",
  "dark_visual",
  "photo",
  "dance",
  "skit",
  "lip_sync",
  "trend_sound",
  "other",
]);
export type PostFormatKey = z.infer<typeof PostFormatKey>;

export const PostFormatClassification = z.object({
  posts: z.array(
    z.object({
      postIndex: z.number().int(),
      format: PostFormatKey,
      confidence: z.enum(["high", "medium", "low"]),
    }),
  ),
});
export type PostFormatClassification = z.infer<typeof PostFormatClassification>;

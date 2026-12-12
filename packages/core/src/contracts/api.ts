import { z } from "zod";
import {
  DataRef,
  IsoDate,
  IsoDateTime,
  Metric,
  Platform,
  PublishPlatform,
  Source,
  TimeOfDay,
} from "./common";
import { DataGap, MascotMessage, PersonaSheet, Recommendation } from "./agents";

/**
 * Request and response schemas for every `/api/*` endpoint.
 * The endpoint list lives in plan/08-api-brief-dennis.md; names here follow it.
 * JSON is camelCase, dates are ISO 8601.
 */

// =====================================================================
// Shared entities
// =====================================================================

export const ArtistSummary = z.object({
  id: z.string(),
  name: z.string(),
  genre: z.string(),
  city: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  isDemo: z.boolean(),
});
export type ArtistSummary = z.infer<typeof ArtistSummary>;

export const OrgSummary = z.object({
  id: z.string(),
  name: z.string(),
  seats: z.number().int(),
  used: z.number().int(),
});
export type OrgSummary = z.infer<typeof OrgSummary>;

export const SocialAccountStatus = z.enum(["connected", "pending", "error", "disconnected"]);
export const SocialAccount = z.object({
  id: z.string(),
  platform: Platform,
  handle: z.string().nullable(),
  /** `provider` = connected through Zernio; `manual` = we only know the public handle. */
  connection: z.enum(["provider", "manual"]),
  status: SocialAccountStatus,
  /**
   * Account we publish to through the provider (Zernio), when connected. Can differ
   * from `handle` (the public account we read), e.g. "publishes to @x". Optional, additive.
   */
  publishHandle: z.string().nullable().optional(),
});
export type SocialAccount = z.infer<typeof SocialAccount>;

// ---------- Planned posts: the backbone of every flow (plan/06) ----------

export const PlannedPostStatus = z.enum([
  "proposed",
  "rejected_by_critic",
  "pending_artist",
  "approved",
  "rejected",
  "media_ready",
  "publishing",
  "posted",
  "missed",
]);
export type PlannedPostStatus = z.infer<typeof PlannedPostStatus>;

export const PlannedPostKind = z.enum(["content", "deadline", "key_moment"]);
export type PlannedPostKind = z.infer<typeof PlannedPostKind>;

/** `archive` = an old video kept for Content refresh; `refresh` = a new clip made from the archive. */
export const MediaKind = z.enum(["raw", "edited", "short", "cover", "archive", "refresh"]);
export type MediaKind = z.infer<typeof MediaKind>;

export const Media = z.object({
  id: z.string(),
  kind: MediaKind,
  mime: z.string(),
  /** Stream URL: `/api/media/:id/file`. */
  url: z.string(),
  durationSec: z.number().nullable(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  parentMediaId: z.string().nullable(),
  plannedPostId: z.string().nullable(),
  createdAt: IsoDateTime,
  /** Short description, e.g. "Refresh: Beton live + the chorus from the video" (refresh clips). */
  description: z.string().nullable().optional(),
  /** Archive items a refresh clip was cut from. */
  sourceItems: z.array(z.string()).optional(),
  /** True for AI-generated images (covers): the UI shows the AI badge (additive). */
  aiGenerated: z.boolean().optional(),
});
export type Media = z.infer<typeof Media>;

// ---------- Content refresh (archive → new clips) ----------

export const ArchiveSource = z.enum(["youtube", "tiktok", "instagram", "upload"]);
export type ArchiveSource = z.infer<typeof ArchiveSource>;
export const ArchiveStatus = z.enum(["listed", "downloading", "ready", "failed"]);
export type ArchiveStatus = z.infer<typeof ArchiveStatus>;

/** One of the artist's existing videos (music video, old post, live clip). */
export const ArchiveItem = z.object({
  id: z.string(),
  source: ArchiveSource,
  title: z.string(),
  /** Original URL; null for uploads. */
  url: z.string().nullable(),
  thumbUrl: z.string().nullable(),
  durationSec: z.number().nullable(),
  views: Metric.nullable(),
  publishedAt: IsoDateTime.nullable(),
  status: ArchiveStatus,
  /** Local copy once downloaded (status "ready"). */
  mediaId: z.string().nullable(),
  /** Optional (additive): why the local copy failed, when status is "failed". */
  failureReason: z.string().nullable().optional(),
});
export type ArchiveItem = z.infer<typeof ArchiveItem>;
export const ArchiveResponse = z.object({ items: z.array(ArchiveItem) });
export type ArchiveResponse = z.infer<typeof ArchiveResponse>;

/** POST /api/refresh → { jobId }; the job's result is `{ mediaIds }` (media of kind "refresh"). */
export const RefreshRequest = z.object({
  archiveItemIds: z.array(z.uuid()).max(10).optional(),
  count: z.number().int().min(1).max(5),
  plannedPostId: z.uuid().optional(),
});
export type RefreshRequest = z.infer<typeof RefreshRequest>;

export const PublishStatus = z.enum(["queued", "publishing", "posted", "failed"]);
export type PublishStatus = z.infer<typeof PublishStatus>;

export const PublishResult = z.object({
  platform: PublishPlatform,
  status: PublishStatus,
  url: z.string().nullable(),
  error: z.string().nullable(),
});
export type PublishResult = z.infer<typeof PublishResult>;

export const PlannedPost = z.object({
  id: z.string(),
  timelineId: z.string().nullable(),
  date: IsoDate,
  time: TimeOfDay.nullable(),
  platforms: z.array(PublishPlatform),
  format: z.string(),
  title: z.string(),
  script: z.string(),
  caption: z.string(),
  hashtags: z.array(z.string()),
  /** "Why this fits you", always backed by the artist's own data. */
  why: z.object({ text: z.string(), dataRefs: z.array(DataRef) }),
  kind: PlannedPostKind,
  status: PlannedPostStatus,
  criticVerdict: z.enum(["approve", "reject"]).nullable(),
  criticReason: z.string().nullable(),
  rejectReason: z.string().nullable(),
  media: z.array(Media),
  publish: z.array(PublishResult),
  /** When the artist approved it (null until approved). Additive. */
  approvedAt: IsoDateTime.nullable().optional(),
  /** Stats of the real posts this plan item became (publish external id ↔ post). Additive. */
  results: z.array(z.lazy(() => PostSummary)).optional(),
  /** A Content refresh clip proposed for this post (the artist can use it instead of new footage). */
  suggestedRefreshMediaId: z.string().nullable().optional(),
});
export type PlannedPost = z.infer<typeof PlannedPost>;

/** A concert or live date (additive, B5). `topCity` = the city is in the artist's top cities. */
export const Show = z.object({
  id: z.string(),
  date: IsoDate,
  city: z.string(),
  venue: z.string().nullable(),
  ticketUrl: z.string().nullable(),
  topCity: z.boolean(),
});
export type Show = z.infer<typeof Show>;
export const ShowList = z.array(Show);
export const ShowRequest = z.object({
  date: IsoDate,
  city: z.string().min(1).max(80),
  venue: z.string().max(120).nullable().optional(),
  ticketUrl: z.url().nullable().optional(),
});

export const Goal = z.object({
  id: z.string(),
  title: z.string(),
  metric: z.string(),
  target: z.number(),
  /** Where we are now. Null when we don't have the number (say so in the UI). */
  current: Metric.nullable(),
  subject: z.string().nullable(),
  deadline: IsoDate,
  status: z.enum(["active", "achieved", "missed"]),
});
export type Goal = z.infer<typeof Goal>;

/** A number on Home / roster. When `metric` is null, `missingMessage` says what's missing. */
export const Stat = z.object({
  key: z.string(),
  label: z.string(),
  metric: Metric.nullable(),
  missingMessage: z.string().nullable(),
});
export type Stat = z.infer<typeof Stat>;

export const PostSummary = z.object({
  id: z.string(),
  platform: Platform,
  url: z.string().nullable(),
  caption: z.string(),
  coverUrl: z.string().nullable(),
  postedAt: IsoDateTime,
  views: z.number().nullable(),
  likes: z.number().nullable(),
  comments: z.number().nullable(),
  shares: z.number().nullable(),
  source: Source,
  capturedAt: IsoDateTime,
});
export type PostSummary = z.infer<typeof PostSummary>;

export const Trend = z.object({
  id: z.string(),
  platform: Platform,
  kind: z.enum(["sound", "hashtag", "breakout_artist"]),
  name: z.string(),
  /** Growth between daily snapshots, as a fraction. */
  growth: z.number().nullable(),
  url: z.string().nullable(),
  source: Source,
  capturedAt: IsoDateTime,
});
export type Trend = z.infer<typeof Trend>;

export const SeriesPoint = z.object({ date: IsoDate, value: z.number() });
export const Series = z.object({
  platform: Platform,
  metric: z.string(),
  label: z.string(),
  points: z.array(SeriesPoint),
  source: Source,
  capturedAt: IsoDateTime,
});
export type Series = z.infer<typeof Series>;

export const CalendarItemKind = z.enum(["post", "deadline", "key_moment", "missed"]);
export type CalendarItemKind = z.infer<typeof CalendarItemKind>;

export const CalendarItem = z.object({
  id: z.string(),
  date: IsoDate,
  time: TimeOfDay.nullable(),
  kind: CalendarItemKind,
  title: z.string(),
  description: z.string().nullable(),
  /** Set for posts, missed posts and deadlines that are planned posts. */
  plannedPostId: z.string().nullable(),
  status: PlannedPostStatus.nullable(),
});
export type CalendarItem = z.infer<typeof CalendarItem>;

export const Consistency = z.object({
  planned: z.number().int(),
  posted: z.number().int(),
  missed: z.number().int(),
});
export type Consistency = z.infer<typeof Consistency>;

// =====================================================================
// Demo, session, dev
// =====================================================================

/** One-step login for the demo: signs in, or creates the account if the email is new (additive). */
export const LoginRequest = z.object({
  email: z.email().max(200),
  password: z.string().min(8, "Folosește cel puțin 8 caractere.").max(128),
});
export type LoginRequest = z.infer<typeof LoginRequest>;
export const LoginResponse = z.object({ created: z.boolean(), redirectTo: z.string() });
export type LoginResponse = z.infer<typeof LoginResponse>;

export const DemoPersona = z.enum(["trap", "pop", "folk", "label"]);
export type DemoPersona = z.infer<typeof DemoPersona>;
export const DemoResponse = z.object({ redirectTo: z.string() });

export const Role = z.enum(["artist", "label_admin"]);
export type Role = z.infer<typeof Role>;

export const Me = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string() }).nullable(),
  role: Role.nullable(),
  artist: ArtistSummary.nullable(),
  org: OrgSummary.nullable(),
  isDemo: z.boolean(),
  /** True once the persona exists; the UI sends new artists to onboarding otherwise. */
  onboarded: z.boolean(),
});
export type Me = z.infer<typeof Me>;

/** Dev scenarios (plan/06-lucru-in-paralel.md). */
export const DevScenario = z.enum([
  "fresh",
  "onboarded",
  "needs-input",
  "review",
  "today",
  "media-ready",
  "posted",
  "missed",
  "label",
]);
export type DevScenario = z.infer<typeof DevScenario>;
export const DevScenarioResponse = z.object({ ok: z.literal(true), redirectTo: z.string() });

export const Health = z.object({ ok: z.literal(true) });

/** Optional body of POST /api/planned-posts/:id/publish. TikTok requires the artist's explicit consent checkbox. Additive. */
export const TikTokPublishOptions = z.object({
  contentPreviewConfirmed: z.boolean(),
  expressConsentGiven: z.boolean(),
  /** From the creator-info endpoint; the server picks one when omitted. */
  privacyLevel: z.string().optional(),
  /** Send to the creator's TikTok inbox instead of posting publicly. */
  draft: z.boolean().optional(),
});
export const PublishRequestBody = z.object({ tiktok: TikTokPublishOptions.optional() });
export type PublishRequestBody = z.infer<typeof PublishRequestBody>;

/** VAPID public key for PushManager.subscribe (null = push not configured). Additive. */
export const PushPublicKey = z.object({ key: z.string().nullable() });

// =====================================================================
// Onboarding and profile
// =====================================================================

export const ConnectUrlQuery = z.object({ platform: PublishPlatform });
export const ConnectUrlResponse = z.object({ url: z.string() });

export const AccountsRequest = z.object({
  accounts: z.array(
    z.object({ platform: Platform, handle: z.string().nullable(), connection: z.enum(["provider", "manual"]) }),
  ),
  spotifyArtistUrl: z.string().nullable().optional(),
});
export const AccountsResponse = z.array(SocialAccount);

export const OnboardingAnswers = z.object({
  goal: z.string(),
  yearsMakingMusic: z.number().int().min(0),
  release: z.object({ title: z.string(), date: IsoDate }).nullable(),
  threeWords: z.array(z.string()).max(3),
  neverDo: z.string(),
});
export type OnboardingAnswers = z.infer<typeof OnboardingAnswers>;

export const Preference = z.object({
  id: z.string(),
  kind: z.enum(["rejected_format", "liked_format", "note"]),
  value: z.string(),
  /** How many rejections taught us this ("learned from 2 rejections"). */
  learnedFrom: z.number().int(),
  createdAt: IsoDateTime,
});
export type Preference = z.infer<typeof Preference>;

export const Profile = z.object({
  artist: ArtistSummary,
  persona: PersonaSheet.nullable(),
  personaVersion: z.number().int().nullable(),
  dataGaps: z.array(DataGap),
  preferences: z.array(Preference),
  accounts: z.array(SocialAccount),
});
export type Profile = z.infer<typeof Profile>;

export const ProfilePatch = z.object({ persona: PersonaSheet.partial() });
export type ProfilePatch = z.infer<typeof ProfilePatch>;

// =====================================================================
// Home and calendar
// =====================================================================

export const WeekDay = z.object({
  date: IsoDate,
  isToday: z.boolean(),
  kinds: z.array(CalendarItemKind),
  /** Status of the day's content post, if there is one. */
  postStatus: PlannedPostStatus.nullable(),
});
export type WeekDay = z.infer<typeof WeekDay>;

export const Home = z.object({
  greeting: z.string(),
  mascotMessage: MascotMessage,
  stats: z.array(Stat).length(3),
  goal: Goal.nullable(),
  week: z.array(WeekDay).length(7),
  today: PlannedPost.nullable(),
  next: PlannedPost.nullable(),
  recommendation: Recommendation.nullable(),
});
export type Home = z.infer<typeof Home>;

export const CalendarQuery = z.object({ from: IsoDate, to: IsoDate });
export const CalendarResponse = z.object({ items: z.array(CalendarItem) });
export type CalendarResponse = z.infer<typeof CalendarResponse>;

export const RescheduleRequest = z.object({ date: IsoDate });

// =====================================================================
// Content planner (timeline)
// =====================================================================

export const TimelineType = z.enum(["release_campaign", "always_on", "tour", "milestone_push"]);
export type TimelineType = z.infer<typeof TimelineType>;

export const TimelineStatus = z.enum(["draft", "generating", "needs_input", "review", "active"]);
export type TimelineStatus = z.infer<typeof TimelineStatus>;

export const CreateTimelineRequest = z.object({
  type: TimelineType,
  goal: z.string(),
  periodStart: IsoDate,
  periodEnd: IsoDate,
  postsCount: z.number().int().min(1).max(60),
  releaseDate: IsoDate.optional(),
  releaseTitle: z.string().optional(),
});
export type CreateTimelineRequest = z.infer<typeof CreateTimelineRequest>;
export const CreateTimelineResponse = z.object({ timelineId: z.string(), jobId: z.string() });

export const PipelineQuestion = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.string()).nullable(),
  answer: z.string().nullable(),
});
export type PipelineQuestion = z.infer<typeof PipelineQuestion>;

export const Timeline = z.object({
  id: z.string(),
  type: TimelineType,
  status: TimelineStatus,
  goal: z.string(),
  periodStart: IsoDate,
  periodEnd: IsoDate,
  postsCount: z.number().int(),
  release: z.object({ title: z.string(), date: IsoDate }).nullable(),
  /** The job currently working on this timeline, if any. */
  jobId: z.string().nullable(),
  /** Unanswered pop-up questions (non-empty while `status` is `needs_input`). */
  questions: z.array(PipelineQuestion),
  /** `pending_artist`, `approved`, `rejected` and `rejected_by_critic` (with `criticReason`). */
  posts: z.array(PlannedPost),
});
export type Timeline = z.infer<typeof Timeline>;

export const TimelineAnswersRequest = z.object({
  answers: z.array(z.object({ questionId: z.string(), answer: z.string() })).min(1),
});

/** GET /api/releases: the artist's releases, newest first (additive). */
export const ReleaseItem = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(["single", "ep", "album"]),
  releaseDate: IsoDate,
  status: z.enum(["planned", "released"]),
  coverMediaId: z.string().nullable(),
});
export type ReleaseItem = z.infer<typeof ReleaseItem>;
export const ReleasesResponse = z.object({ items: z.array(ReleaseItem) });
export type ReleasesResponse = z.infer<typeof ReleasesResponse>;

/** POST /api/onboarding/answers: `jobId` when the rider is being rewritten with the answers (additive). */
export const AnswersResponse = z.object({ ok: z.literal(true), jobId: z.string().optional() });
export type AnswersResponse = z.infer<typeof AnswersResponse>;

export const DecisionRequest = z.object({
  decision: z.enum(["approve", "reject"]),
  /** Required in the UI for reject: quick chips ("not my style") and/or free text. */
  reason: z.string().optional(),
});
export type DecisionRequest = z.infer<typeof DecisionRequest>;

// =====================================================================
// Daily: today's post
// =====================================================================

export const UploadMediaFields = z.object({ plannedPostId: z.string().optional() });

export const PlannedPostPatch = z.object({
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  platforms: z.array(PublishPlatform).optional(),
  mediaIds: z.array(z.string()).optional(),
});
export type PlannedPostPatch = z.infer<typeof PlannedPostPatch>;

// =====================================================================
// Tools
// =====================================================================

export const ShortsRequest = z.object({ mediaId: z.string() });

export const TextPreset = z.enum(["clean", "bold", "subtitle"]);
export const EditRequest = z.object({
  mediaId: z.string(),
  trim: z.object({ start: z.number().min(0), end: z.number().positive() }),
  /** Horizontal offset of the 9:16 window, 0 = left edge, 1 = right edge. */
  crop: z.object({ x: z.number().min(0).max(1) }),
  text: z
    .object({ value: z.string(), position: z.enum(["top", "center", "bottom"]), preset: TextPreset })
    .optional(),
  plannedPostId: z.string().optional(),
});
export type EditRequest = z.infer<typeof EditRequest>;

export const CoverRequest = z.object({ releaseId: z.string(), mood: z.array(z.string()).min(1) });

export const MediaQuery = z.object({ kind: MediaKind.optional() });
export const MediaList = z.array(Media);

// =====================================================================
// Analytics (precomputed every morning at 06:00 Europe/Bucharest)
// =====================================================================

export const Analytics = z.object({
  updatedAt: IsoDateTime,
  growth: z.array(Series),
  goalProgress: Goal.nullable(),
  whatWorked: z.array(z.object({ post: PostSummary, multiple: z.number(), why: z.string() })),
  consistency: Consistency,
  breakouts: z.array(Trend),
  trends: z.array(z.object({ trend: Trend, fitsBecause: z.string() })),
  recommendations: z.array(Recommendation),
  /**
   * Best songs, top first (plan/16). Optional until Track B fills it: the UI shows a
   * fixture-free empty state when it is missing. `coverUrl` is the release artwork.
   */
  topSongs: z
    .array(
      z.object({
        title: z.string(),
        releaseTitle: z.string().nullable(),
        coverUrl: z.string().nullable(),
        metric: z.enum(["streams", "views", "plays"]),
        value: z.number(),
        delta7d: z.number().nullable(),
        platform: Platform,
        url: z.string().nullable(),
        source: Source,
        capturedAt: IsoDateTime,
      }),
    )
    .optional(),
});
export type Analytics = z.infer<typeof Analytics>;

// =====================================================================
// Notifications (plan/07-track-a.md §5)
// =====================================================================

export const NotificationType = z.enum([
  "post_day",
  "deadline_tomorrow",
  "missed_post",
  "quiet_streak",
  "milestone",
  "plan_ready",
  "needs_input",
  "published",
  "publish_failed",
  "daily_brief",
]);
export type NotificationType = z.infer<typeof NotificationType>;

export const Notification = z.object({
  id: z.string(),
  type: NotificationType,
  title: z.string(),
  body: z.string(),
  deepLink: z.string(),
  createdAt: IsoDateTime,
  readAt: IsoDateTime.nullable(),
});
export type Notification = z.infer<typeof Notification>;
export const NotificationList = z.array(Notification);

export const NotificationSettings = z.object({
  disabledTypes: z.array(NotificationType),
  quietHours: z.object({ start: TimeOfDay, end: TimeOfDay }),
});
export type NotificationSettings = z.infer<typeof NotificationSettings>;

export const PushSubscribeRequest = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string(), auth: z.string() }),
});

// =====================================================================
// Record label (admin only)
// =====================================================================

export const RosterArtist = z.object({
  artist: ArtistSummary,
  stats: z.array(Stat),
  consistency: Consistency,
  goal: Goal.nullable(),
  trend: z.enum(["up", "flat", "down"]),
});
export type RosterArtist = z.infer<typeof RosterArtist>;

export const Roster = z.object({
  org: OrgSummary,
  /** Breakout Radar: artists whose growth is accelerating (7d slope vs 30d slope). */
  radar: z.array(
    z.object({
      artist: ArtistSummary,
      acceleration: z.number(),
      series: z.array(SeriesPoint),
      /** Where the series (and so the acceleration) comes from. */
      source: Source,
      capturedAt: IsoDateTime,
    }),
  ),
  artists: z.array(RosterArtist),
});
export type Roster = z.infer<typeof Roster>;

export const LabelArtistDetail = z.object({
  artist: ArtistSummary,
  stats: z.array(Stat),
  goals: z.array(Goal),
  consistency: Consistency,
  calendar: z.array(CalendarItem),
  posts: z.array(PostSummary),
});
export type LabelArtistDetail = z.infer<typeof LabelArtistDetail>;

export const InviteRequest = z.object({ email: z.email().optional() });
export const InviteResponse = z.object({ url: z.string() });
export const Invite = z.object({
  id: z.string(),
  email: z.string().nullable(),
  url: z.string(),
  status: z.enum(["pending", "accepted", "expired", "canceled"]),
  createdAt: IsoDateTime,
});
export type Invite = z.infer<typeof Invite>;
export const InviteList = z.array(Invite);

/** Public view of an invite link (/invite/[token]) before signing in. Additive (B1). */
export const InviteInfo = z.object({
  id: z.string(),
  labelName: z.string(),
  status: z.enum(["pending", "accepted", "expired", "canceled", "full"]),
});
export type InviteInfo = z.infer<typeof InviteInfo>;
export const InviteAcceptResponse = z.object({ redirectTo: z.string() });

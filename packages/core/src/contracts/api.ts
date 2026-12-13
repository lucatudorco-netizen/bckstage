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
import { DataGap, MascotMessage, PersonaSheet, Recommendation, VideoCard } from "./agents";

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
  connection: z.enum(["provider", "manual"]),
  status: SocialAccountStatus,
  publishHandle: z.string().nullable().optional(),
});
export type SocialAccount = z.infer<typeof SocialAccount>;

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

export const MediaKind = z.enum(["raw", "edited", "short", "cover", "archive", "refresh"]);
export type MediaKind = z.infer<typeof MediaKind>;

export const Media = z.object({
  id: z.string(),
  kind: MediaKind,
  mime: z.string(),
  url: z.string(),
  durationSec: z.number().nullable(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  parentMediaId: z.string().nullable(),
  plannedPostId: z.string().nullable(),
  createdAt: IsoDateTime,
  description: z.string().nullable().optional(),
  sourceItems: z.array(z.string()).optional(),
  aiGenerated: z.boolean().optional(),
  /** What the clip is, e.g. "5 minute · videoclip oficial". From understandMedia. */
  title: z.string().nullable().optional(),
  /** Short tag, e.g. "Live · Expirat", "Acustic · acasă". */
  label: z.string().nullable().optional(),
  sourcePlatform: z.enum(["youtube", "tiktok", "instagram", "upload"]).nullable().optional(),
  /** Views of the artist's post this clip comes from (source + date). */
  views: Metric.nullable().optional(),
  thumbUrl: z.string().nullable().optional(),
  videoCard: VideoCard.nullable().optional(),
  /** Song title when the clip is one of the artist's songs (music video or live). */
  song: z.string().nullable().optional(),
});
export type Media = z.infer<typeof Media>;

export const ArchiveSource = z.enum(["youtube", "tiktok", "instagram", "upload"]);
export type ArchiveSource = z.infer<typeof ArchiveSource>;
export const ArchiveStatus = z.enum(["listed", "downloading", "ready", "failed"]);
export type ArchiveStatus = z.infer<typeof ArchiveStatus>;

export const ArchiveItem = z.object({
  id: z.string(),
  source: ArchiveSource,
  title: z.string(),
  url: z.string().nullable(),
  thumbUrl: z.string().nullable(),
  durationSec: z.number().nullable(),
  views: Metric.nullable(),
  publishedAt: IsoDateTime.nullable(),
  status: ArchiveStatus,
  mediaId: z.string().nullable(),
  failureReason: z.string().nullable().optional(),
});
export type ArchiveItem = z.infer<typeof ArchiveItem>;
export const ArchiveResponse = z.object({ items: z.array(ArchiveItem) });
export type ArchiveResponse = z.infer<typeof ArchiveResponse>;

export const RefreshSound = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("original") }),
  /** One of the artist's songs (GET /api/songs). startSec omitted: the chorus is found automatically. */
  z.object({ mode: z.literal("song"), mediaId: z.uuid(), startSec: z.number().min(0).optional() }),
]);
export type RefreshSound = z.infer<typeof RefreshSound>;

export const RefreshRequest = z.object({
  archiveItemIds: z.array(z.uuid()).max(10).optional(),
  count: z.number().int().min(1).max(5),
  plannedPostId: z.uuid().optional(),
  /** Gallery clips to cut from (1–5). Takes precedence over archiveItemIds. */
  mediaIds: z.array(z.uuid()).min(1).max(5).optional(),
  /** Free text or the idea the clip is for. */
  brief: z.string().max(1000).optional(),
  sound: RefreshSound.optional(),
});
export type RefreshRequest = z.infer<typeof RefreshRequest>;

/** A moment the AI picked in a gallery clip, with why (e.g. "0:42–0:51: publicul cântă refrenul"). */
export const RefreshMoment = z.object({
  mediaId: z.string(),
  start: z.number(),
  end: z.number(),
  reason: z.string(),
});
export type RefreshMoment = z.infer<typeof RefreshMoment>;

export const RefreshVariant = z.object({
  /** The rendered vertical clip (in the gallery, kind "refresh"). */
  mediaId: z.string(),
  title: z.string(),
  why: z.string(),
  hook: z.string(),
  /** Indexes into moments, in play order. */
  momentIndexes: z.array(z.number().int()),
  durationSec: z.number(),
  sound: z.object({ mode: z.enum(["original", "song"]), mediaId: z.string().nullable(), song: z.string().nullable() }),
});
export type RefreshVariant = z.infer<typeof RefreshVariant>;

/** `result` of a finished refresh.generate or clip.make job. */
export const RefreshResult = z.object({
  mediaIds: z.array(z.string()),
  moments: z.array(RefreshMoment).optional(),
  variants: z.array(RefreshVariant).optional(),
  /** clip.make only: which gallery clips were chosen for the idea, and why. */
  sources: z.array(z.object({ mediaId: z.string(), reason: z.string() })).optional(),
});
export type RefreshResult = z.infer<typeof RefreshResult>;

export const SongItem = z.object({
  mediaId: z.string(),
  song: z.string(),
  title: z.string().nullable(),
  durationSec: z.number().nullable(),
  thumbUrl: z.string().nullable(),
});
export const SongsResponse = z.object({ items: z.array(SongItem) });
export type SongsResponse = z.infer<typeof SongsResponse>;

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
  why: z.object({ text: z.string(), dataRefs: z.array(DataRef) }),
  kind: PlannedPostKind,
  status: PlannedPostStatus,
  criticVerdict: z.enum(["approve", "reject"]).nullable(),
  criticReason: z.string().nullable(),
  rejectReason: z.string().nullable(),
  media: z.array(Media),
  publish: z.array(PublishResult),
  approvedAt: IsoDateTime.nullable().optional(),
  results: z.array(z.lazy(() => PostSummary)).optional(),
  suggestedRefreshMediaId: z.string().nullable().optional(),
  /** Gallery clips chosen for this idea by "Fă clipul" (POST /api/planned-posts/:id/make-clip). */
  suggestedSourceMediaIds: z.array(z.string()).optional(),
  suggestedSources: z.array(z.object({ mediaId: z.string(), reason: z.string() })).optional(),
});
export type PlannedPost = z.infer<typeof PlannedPost>;

export const Show = z.object({
  id: z.string(),
  date: IsoDate,
  city: z.string(),
  venue: z.string().nullable(),
  ticketUrl: z.string().nullable(),
  topCity: z.boolean(),
  /** Where we know it from: the artist's post that announced it. */
  source: z.object({ postId: z.string(), platform: Platform, url: z.string().nullable(), postedAt: IsoDateTime, text: z.string() }).nullable().optional(),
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
  current: Metric.nullable(),
  subject: z.string().nullable(),
  deadline: IsoDate,
  status: z.enum(["active", "achieved", "missed"]),
});
export type Goal = z.infer<typeof Goal>;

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
  onboarded: z.boolean(),
});
export type Me = z.infer<typeof Me>;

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

export const TikTokPublishOptions = z.object({
  contentPreviewConfirmed: z.boolean(),
  expressConsentGiven: z.boolean(),
  privacyLevel: z.string().optional(),
  draft: z.boolean().optional(),
});
export const PublishRequestBody = z.object({ tiktok: TikTokPublishOptions.optional() });
export type PublishRequestBody = z.infer<typeof PublishRequestBody>;

export const PushPublicKey = z.object({ key: z.string().nullable() });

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

export const WeekDay = z.object({
  date: IsoDate,
  isToday: z.boolean(),
  kinds: z.array(CalendarItemKind),
  postStatus: PlannedPostStatus.nullable(),
  /** The day's content post, so the day can open it. */
  postId: z.string().nullable().optional(),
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
  /** The newest plan waiting for the artist's review, so the welcome can send them straight to it. */
  reviewTimelineId: z.string().nullable().optional(),
});
export type Home = z.infer<typeof Home>;

export const CalendarQuery = z.object({ from: IsoDate, to: IsoDate });
export const CalendarResponse = z.object({ items: z.array(CalendarItem) });
export type CalendarResponse = z.infer<typeof CalendarResponse>;

export const RescheduleRequest = z.object({ date: IsoDate });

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
  jobId: z.string().nullable(),
  questions: z.array(PipelineQuestion),
  posts: z.array(PlannedPost),
});
export type Timeline = z.infer<typeof Timeline>;

export const TimelineAnswersRequest = z.object({
  answers: z.array(z.object({ questionId: z.string(), answer: z.string() })).min(1),
});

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

export const AnswersResponse = z.object({ ok: z.literal(true), jobId: z.string().optional() });
export type AnswersResponse = z.infer<typeof AnswersResponse>;

export const DecisionRequest = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().optional(),
});
export type DecisionRequest = z.infer<typeof DecisionRequest>;

export const UploadMediaFields = z.object({ plannedPostId: z.string().optional() });

export const PlannedPostPatch = z.object({
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  platforms: z.array(PublishPlatform).optional(),
  mediaIds: z.array(z.string()).optional(),
});
export type PlannedPostPatch = z.infer<typeof PlannedPostPatch>;

export const ShortsRequest = z.object({ mediaId: z.string() });

export const TextPreset = z.enum(["clean", "bold", "subtitle"]);
export const EditRequest = z.object({
  mediaId: z.string(),
  trim: z.object({ start: z.number().min(0), end: z.number().positive() }),
  crop: z.object({ x: z.number().min(0).max(1) }),
  text: z
    .object({ value: z.string(), position: z.enum(["top", "center", "bottom"]), preset: TextPreset })
    .optional(),
  plannedPostId: z.string().optional(),
});
export type EditRequest = z.infer<typeof EditRequest>;

export const EditSuggestRequest = z.object({ mediaId: z.string(), plannedPostId: z.string().optional() });
export type EditSuggestRequest = z.infer<typeof EditSuggestRequest>;
/** Ready-to-apply editor settings (same shapes as EditRequest), each with why. */
export const EditSuggestion = z.object({
  mediaId: z.string(),
  trim: z.object({ start: z.number(), end: z.number() }),
  crop: z.object({ x: z.number().min(0).max(1) }),
  text: z.object({ value: z.string(), position: z.enum(["top", "center", "bottom"]), preset: TextPreset }),
  reasons: z.object({ trim: z.string(), crop: z.string(), text: z.string() }),
  source: z.enum(["ai", "rules"]),
});
export type EditSuggestion = z.infer<typeof EditSuggestion>;

export const CoverRequest = z.object({ releaseId: z.string(), mood: z.array(z.string()).min(1) });

export const MediaQuery = z.object({ kind: MediaKind.optional() });
export const MediaList = z.array(Media);

export const Analytics = z.object({
  updatedAt: IsoDateTime,
  growth: z.array(Series),
  goalProgress: Goal.nullable(),
  whatWorked: z.array(z.object({ post: PostSummary, multiple: z.number(), why: z.string(), formatLabel: z.string().optional() })),
  consistency: Consistency,
  breakouts: z.array(Trend),
  trends: z.array(z.object({ trend: Trend, fitsBecause: z.string() })),
  recommendations: z.array(Recommendation),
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
  radar: z.array(
    z.object({
      artist: ArtistSummary,
      acceleration: z.number(),
      series: z.array(SeriesPoint),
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

export const InviteInfo = z.object({
  id: z.string(),
  labelName: z.string(),
  status: z.enum(["pending", "accepted", "expired", "canceled", "full"]),
});
export type InviteInfo = z.infer<typeof InviteInfo>;
export const InviteAcceptResponse = z.object({ redirectTo: z.string() });

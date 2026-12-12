/**
 * Drizzle schema (plan/02-arhitectura.md, "Modelul de date").
 * Edited only by Track B. After a change: `pnpm db:generate` and commit the migration.
 *
 * Conventions:
 * - uuid primary keys for our tables; Better Auth tables use text ids.
 * - Status/kind columns are `text` typed with the contract enums (no pg enums,
 *   so adding a value never needs a migration).
 * - Every row holding a number has `source` and `captured_at`.
 */
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type {
  DataRef,
  DataGap,
  IdeaPool,
  JobStatus,
  JobStep,
  JobType,
  MascotMessage,
  MediaKind,
  ArchiveSource,
  ArchiveStatus,
  NotificationType,
  OnboardingAnswers,
  PersonaSheet,
  Platform,
  PlannedPostKind,
  PlannedPostStatus,
  PublishPlatform,
  PublishStatus,
  Recommendation,
  Source,
  TimelineBrief,
  TimelineStatus,
  TimelineType,
} from "../contracts";
import { organization, user } from "./auth-schema";

export * from "./auth-schema";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull();
const capturedAt = () => timestamp("captured_at", { withTimezone: true }).notNull();
const source = () => text("source").$type<Source>().notNull();

// ---------------------------------------------------------------------------
// Artists and their accounts
// ---------------------------------------------------------------------------

export const artists = pgTable(
  "artists",
  {
    id: id(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** Record label (Better Auth organization) the artist belongs to. */
    orgId: text("org_id").references(() => organization.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    genre: text("genre").notNull(),
    city: text("city"),
    country: text("country"),
    avatarUrl: text("avatar_url"),
    spotifyArtistId: text("spotify_artist_id"),
    /** Zernio profile id, once the artist connects accounts (B6). */
    providerProfileId: text("provider_profile_id"),
    handles: jsonb("handles").$type<Partial<Record<Platform, string>>>().default({}).notNull(),
    onboardingAnswers: jsonb("onboarding_answers").$type<OnboardingAnswers>(),
    timezone: text("timezone").default("Europe/Bucharest").notNull(),
    isDemo: boolean("is_demo").default(false).notNull(),
    /** Stable key for demo artists: trap | pop | folk | shadow-1… */
    demoKey: text("demo_key").unique(),
    createdAt: createdAt(),
  },
  (t) => [index("artists_user_idx").on(t.userId), index("artists_org_idx").on(t.orgId)],
);

export const socialAccounts = pgTable(
  "social_accounts",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    platform: text("platform").$type<Platform>().notNull(),
    handle: text("handle"),
    connection: text("connection").$type<"provider" | "manual">().notNull(),
    providerAccountId: text("provider_account_id"),
    /**
     * Username of the provider (Zernio) account we publish to. It can differ from
     * `handle`, the public account we READ (e.g. a demo test account publishes while
     * the artist's real handle is scraped). A connection never overwrites `handle`.
     */
    publishHandle: text("publish_handle"),
    status: text("status").$type<"connected" | "pending" | "error" | "disconnected">().notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("social_accounts_artist_platform_uq").on(t.artistId, t.platform)],
);

// ---------------------------------------------------------------------------
// Data: posts, metrics, trends
// ---------------------------------------------------------------------------

export const posts = pgTable(
  "posts",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    platform: text("platform").$type<Platform>().notNull(),
    externalId: text("external_id").notNull(),
    url: text("url"),
    caption: text("caption").default("").notNull(),
    coverUrl: text("cover_url"),
    /** Our classification, e.g. "studio_snippet", "live_clip" (used for stats per format). */
    format: text("format"),
    postedAt: timestamp("posted_at", { withTimezone: true }).notNull(),
    views: integer("views"),
    likes: integer("likes"),
    comments: integer("comments"),
    shares: integer("shares"),
    sound: text("sound"),
    /** Video length in seconds, when the source gives it (used to classify the format). */
    durationSec: integer("duration_sec"),
    source: source(),
    capturedAt: capturedAt(),
  },
  (t) => [
    // Per artist: two accounts reading the same public handle each keep their own copy
    // (a global key let the second account's ingest update the first one's rows).
    uniqueIndex("posts_artist_platform_external_uq").on(t.artistId, t.platform, t.externalId),
    index("posts_artist_posted_idx").on(t.artistId, t.postedAt),
  ],
);

export const metricSnapshots = pgTable(
  "metric_snapshots",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    platform: text("platform").$type<Platform>().notNull(),
    /** followers | monthly_listeners | streams | views_7d | … */
    metric: text("metric").notNull(),
    /** Optional subject, e.g. a track title for `streams`. */
    subject: text("subject"),
    value: doublePrecision("value").notNull(),
    source: source(),
    capturedAt: capturedAt(),
    /** Local day of the snapshot; one row per artist/platform/metric/subject/day (reruns update it). */
    day: date("day")
      .generatedAlwaysAs(sql`(timezone('Europe/Bucharest', captured_at))::date`)
      .notNull(),
  },
  (t) => [
    index("metric_snapshots_lookup_idx").on(t.artistId, t.metric, t.capturedAt),
    unique("metric_snapshots_daily_uq").on(t.artistId, t.platform, t.metric, t.subject, t.day).nullsNotDistinct(),
  ],
);

export const trends = pgTable(
  "trends",
  {
    id: id(),
    platform: text("platform").$type<Platform>().notNull(),
    kind: text("kind").$type<"sound" | "hashtag" | "breakout_artist">().notNull(),
    name: text("name").notNull(),
    genre: text("genre"),
    growth: doublePrecision("growth"),
    url: text("url"),
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    source: source(),
    capturedAt: capturedAt(),
  },
  (t) => [index("trends_kind_captured_idx").on(t.kind, t.capturedAt)],
);

// ---------------------------------------------------------------------------
// Persona, preferences, goals, releases
// ---------------------------------------------------------------------------

export const personas = pgTable(
  "personas",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    sheet: jsonb("sheet").$type<PersonaSheet>().notNull(),
    dataGaps: jsonb("data_gaps").$type<DataGap[]>().default([]).notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("personas_artist_version_uq").on(t.artistId, t.version)],
);

/** What the app learns from rejections (principle 7). */
export const preferences = pgTable("preferences", {
  id: id(),
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"rejected_format" | "liked_format" | "note">().notNull(),
  value: text("value").notNull(),
  learnedFrom: integer("learned_from").default(1).notNull(),
  sourcePlannedPostId: uuid("source_planned_post_id"),
  createdAt: createdAt(),
});

/** The artist's Spotify top tracks (Apify), for "Best songs": cover art and link. Play counts go to metric_snapshots. */
export const spotifyTracks = pgTable(
  "spotify_tracks",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    trackId: text("track_id").notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    coverUrl: text("cover_url"),
    rank: integer("rank").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("spotify_tracks_artist_track_uq").on(t.artistId, t.trackId)],
);

export const releases = pgTable("releases", {
  id: id(),
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  type: text("type").$type<"single" | "ep" | "album">().default("single").notNull(),
  releaseDate: date("release_date", { mode: "string" }).notNull(),
  status: text("status").$type<"planned" | "released">().notNull(),
  coverMediaId: uuid("cover_media_id"),
  createdAt: createdAt(),
});

/** Concerts and other live dates (D5 key moments). Each one shows on the calendar as a key moment. */
export const shows = pgTable(
  "shows",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    city: text("city").notNull(),
    venue: text("venue"),
    ticketUrl: text("ticket_url"),
    createdAt: createdAt(),
  },
  (t) => [index("shows_artist_date_idx").on(t.artistId, t.date)],
);

export const goals = pgTable("goals", {
  id: id(),
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  metric: text("metric").notNull(),
  target: doublePrecision("target").notNull(),
  subject: text("subject"),
  deadline: date("deadline", { mode: "string" }).notNull(),
  status: text("status").$type<"active" | "achieved" | "missed">().default("active").notNull(),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------
// Timelines and planned posts
// ---------------------------------------------------------------------------

export const timelines = pgTable("timelines", {
  id: id(),
  artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
  type: text("type").$type<TimelineType>().notNull(),
  goal: text("goal").notNull(),
  goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
  releaseId: uuid("release_id").references(() => releases.id, { onDelete: "set null" }),
  periodStart: date("period_start", { mode: "string" }).notNull(),
  periodEnd: date("period_end", { mode: "string" }).notNull(),
  postsCount: integer("posts_count").notNull(),
  answers: jsonb("answers").$type<Record<string, unknown>>().default({}).notNull(),
  brief: jsonb("brief").$type<TimelineBrief>(),
  /** Agent 1's idea pool, kept so a resumed pipeline (after needs_input) starts at the planner. */
  ideas: jsonb("ideas").$type<IdeaPool>(),
  status: text("status").$type<TimelineStatus>().default("draft").notNull(),
  /** The job currently working on this timeline. */
  jobId: uuid("job_id"),
  createdAt: createdAt(),
});

/** Pop-up questions asked while the pipeline is in `needs_input`. */
export const pipelineQuestions = pgTable("pipeline_questions", {
  id: id(),
  timelineId: uuid("timeline_id").notNull().references(() => timelines.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  options: jsonb("options").$type<string[] | null>(),
  answer: text("answer"),
  askedAt: timestamp("asked_at", { withTimezone: true }).defaultNow().notNull(),
  answeredAt: timestamp("answered_at", { withTimezone: true }),
});

export const plannedPosts = pgTable(
  "planned_posts",
  {
    id: id(),
    timelineId: uuid("timeline_id").references(() => timelines.id, { onDelete: "set null" }),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    /** HH:MM, artist's local time. */
    time: text("time"),
    platforms: jsonb("platforms").$type<PublishPlatform[]>().default([]).notNull(),
    format: text("format").default("").notNull(),
    title: text("title").notNull(),
    script: text("script").default("").notNull(),
    caption: text("caption").default("").notNull(),
    hashtags: jsonb("hashtags").$type<string[]>().default([]).notNull(),
    why: text("why").default("").notNull(),
    dataRefs: jsonb("data_refs").$type<DataRef[]>().default([]).notNull(),
    servesGoal: text("serves_goal"),
    kind: text("kind").$type<PlannedPostKind>().default("content").notNull(),
    criticVerdict: text("critic_verdict").$type<"approve" | "reject">(),
    criticReason: text("critic_reason"),
    status: text("status").$type<PlannedPostStatus>().default("proposed").notNull(),
    rejectReason: text("reject_reason"),
    /** Set when the artist approves (decision or accept-all). post.publish refuses without it. */
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: text("approved_by"),
    /** Date before the last reschedule, so "undo" can move it back even when that day has passed. */
    rescheduledFrom: date("rescheduled_from", { mode: "string" }),
    /** A refresh clip proposed for this post when there's no new footage. */
    suggestedRefreshMediaId: uuid("suggested_refresh_media_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("planned_posts_artist_date_idx").on(t.artistId, t.date),
    index("planned_posts_timeline_idx").on(t.timelineId),
  ],
);

// ---------------------------------------------------------------------------
// Media, editing, publishing
// ---------------------------------------------------------------------------

export const media = pgTable(
  "media",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    plannedPostId: uuid("planned_post_id").references(() => plannedPosts.id, { onDelete: "set null" }),
    kind: text("kind").$type<MediaKind>().notNull(),
    /** Path relative to UPLOAD_DIR. */
    path: text("path").notNull(),
    mime: text("mime").notNull(),
    durationSec: doublePrecision("duration_sec"),
    width: integer("width"),
    height: integer("height"),
    parentMediaId: uuid("parent_media_id"),
    description: text("description"),
    sourceItems: jsonb("source_items").$type<string[]>(),
    aiGenerated: boolean("ai_generated").default(false).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("media_artist_idx").on(t.artistId), index("media_planned_post_idx").on(t.plannedPostId)],
);

/** The artist's existing videos, used by Content refresh. */
export const archiveItems = pgTable(
  "archive_items",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    source: text("source").$type<ArchiveSource>().notNull(),
    /** Id on the platform (video id); null for uploads. */
    externalId: text("external_id"),
    title: text("title").notNull(),
    url: text("url"),
    thumbUrl: text("thumb_url"),
    durationSec: doublePrecision("duration_sec"),
    views: integer("views"),
    viewsSource: text("views_source").$type<Source>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    status: text("status").$type<ArchiveStatus>().default("listed").notNull(),
    /** Why the local copy failed (status "failed"), safe to show to the artist. */
    failureReason: text("failure_reason"),
    mediaId: uuid("media_id").references(() => media.id, { onDelete: "set null" }),
    capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("archive_items_artist_idx").on(t.artistId),
    uniqueIndex("archive_items_external_idx").on(t.artistId, t.source, t.externalId),
  ],
);

export const editJobs = pgTable("edit_jobs", {
  id: id(),
  mediaId: uuid("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
  type: text("type").$type<"auto_shorts" | "trim_crop_text" | "ai_effects">().notNull(),
  params: jsonb("params").$type<Record<string, unknown>>().default({}).notNull(),
  status: text("status").$type<JobStatus>().default("queued").notNull(),
  outputMediaIds: jsonb("output_media_ids").$type<string[]>().default([]).notNull(),
  error: text("error"),
  jobId: uuid("job_id"),
  createdAt: createdAt(),
});

export const publishJobs = pgTable(
  "publish_jobs",
  {
    id: id(),
    plannedPostId: uuid("planned_post_id").notNull().references(() => plannedPosts.id, { onDelete: "cascade" }),
    platform: text("platform").$type<PublishPlatform>().notNull(),
    provider: text("provider").$type<"zernio" | "demo">().notNull(),
    status: text("status").$type<PublishStatus>().default("queued").notNull(),
    externalPostId: text("external_post_id"),
    url: text("url"),
    error: text("error"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("publish_jobs_planned_post_idx").on(t.plannedPostId),
    // One record per platform: a double tap or retry reuses it instead of publishing twice.
    uniqueIndex("publish_jobs_post_platform_uq").on(t.plannedPostId, t.platform),
  ],
);

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    type: text("type").$type<NotificationType>().notNull(),
    /** One notification per event (e.g. "post_day:<plannedPostId>"), so reminders.tick can run every 15 min. */
    dedupeKey: text("dedupe_key").unique(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    deepLink: text("deep_link").notNull(),
    plannedPostId: uuid("planned_post_id").references(() => plannedPosts.id, { onDelete: "set null" }),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    /** Set when a Web Push went out (max 2 per day; the rest stay in the inbox). */
    pushedAt: timestamp("pushed_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_artist_due_idx").on(t.artistId, t.dueAt)],
);

export const notificationSettings = pgTable("notification_settings", {
  artistId: uuid("artist_id")
    .primaryKey()
    .references(() => artists.id, { onDelete: "cascade" }),
  disabledTypes: jsonb("disabled_types").$type<NotificationType[]>().default([]).notNull(),
  quietStart: text("quiet_start").default("22:00").notNull(),
  quietEnd: text("quiet_end").default("09:00").notNull(),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: id(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  keys: jsonb("keys").$type<{ p256dh: string; auth: string }>().notNull(),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------
// Jobs, precomputed reads, agent runs
// ---------------------------------------------------------------------------

/** Every long job the UI can poll via GET /api/jobs/:id (plan/08). pg-boss keeps its own tables. */
export const jobs = pgTable(
  "jobs",
  {
    id: id(),
    type: text("type").$type<JobType>().notNull(),
    status: text("status").$type<JobStatus>().default("queued").notNull(),
    steps: jsonb("steps").$type<JobStep[]>().default([]).notNull(),
    progress: integer("progress").default(0).notNull(),
    input: jsonb("input").$type<Record<string, unknown>>().default({}).notNull(),
    result: jsonb("result").$type<Record<string, unknown>>(),
    error: jsonb("error").$type<{ code: string; message: string }>(),
    artistId: uuid("artist_id").references(() => artists.id, { onDelete: "cascade" }),
    timelineId: uuid("timeline_id").references(() => timelines.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("jobs_artist_idx").on(t.artistId)],
);

/**
 * Written every morning by analytics.daily so Home and Analytics are instant reads.
 * One row per artist per day.
 */
export const dailyInsights = pgTable(
  "daily_insights",
  {
    id: id(),
    artistId: uuid("artist_id").notNull().references(() => artists.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    mascotMessage: jsonb("mascot_message").$type<MascotMessage>().notNull(),
    recommendations: jsonb("recommendations").$type<Recommendation[]>().default([]).notNull(),
    /** Precomputed Analytics payload (contracts/api.ts `Analytics`). */
    analytics: jsonb("analytics").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("daily_insights_artist_day_uq").on(t.artistId, t.day)],
);

/** Debug + cost log for every Claude call (budget ~$100). */
export const agentRuns = pgTable(
  "agent_runs",
  {
    id: id(),
    agent: text("agent").notNull(),
    artistId: uuid("artist_id").references(() => artists.id, { onDelete: "set null" }),
    timelineId: uuid("timeline_id").references(() => timelines.id, { onDelete: "set null" }),
    input: jsonb("input").$type<unknown>(),
    output: jsonb("output").$type<unknown>(),
    inputTokens: integer("input_tokens").default(0).notNull(),
    outputTokens: integer("output_tokens").default(0).notNull(),
    costUsd: doublePrecision("cost_usd").default(0).notNull(),
    durationMs: integer("duration_ms").default(0).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("agent_runs_created_idx").on(t.createdAt)],
);

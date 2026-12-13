import type {
  ArtistSummary,
  CalendarItem,
  Media,
  Metric,
  Notification,
  PlannedPost,
  PostSummary,
  PublishResult,
  SocialAccount,
  Trend,
} from "../contracts";
import type { artists, media, notifications, plannedPosts, posts, publishJobs, socialAccounts, trends } from "../db/schema";

type Row<T extends { $inferSelect: unknown }> = T["$inferSelect"];

export const toArtistSummary = (a: Row<typeof artists>): ArtistSummary => ({
  id: a.id,
  name: a.name,
  genre: a.genre,
  city: a.city,
  avatarUrl: a.avatarUrl,
  isDemo: a.isDemo,
});

export const toMedia = (m: Row<typeof media>, extra: { views?: Metric | null } = {}): Media => ({
  id: m.id,
  kind: m.kind,
  mime: m.mime,
  url: `/api/media/${m.id}/file`,
  durationSec: m.durationSec,
  width: m.width,
  height: m.height,
  parentMediaId: m.parentMediaId,
  plannedPostId: m.plannedPostId,
  createdAt: m.createdAt.toISOString(),
  description: m.description,
  sourceItems: m.sourceItems ?? undefined,
  aiGenerated: m.aiGenerated,
  title: m.title,
  label: m.label,
  sourcePlatform: (m.sourcePlatform as Media["sourcePlatform"]) ?? null,
  views: extra.views ?? null,
  thumbUrl: m.mime.startsWith("video/") ? `/api/media/${m.id}/thumb` : `/api/media/${m.id}/file`,
  videoCard: m.videoCard,
  song: m.song,
});

export const toPublishResult = (p: Row<typeof publishJobs>): PublishResult => ({
  platform: p.platform,
  status: p.status,
  url: p.url,
  error: p.error,
});

export const toPlannedPost = (
  p: Row<typeof plannedPosts>,
  extra: { media?: Row<typeof media>[]; publish?: Row<typeof publishJobs>[]; results?: Row<typeof posts>[] } = {},
): PlannedPost => ({
  id: p.id,
  timelineId: p.timelineId,
  date: p.date,
  time: p.time,
  platforms: p.platforms,
  format: p.format,
  title: p.title,
  script: p.script,
  caption: p.caption,
  hashtags: p.hashtags,
  why: { text: p.why, dataRefs: p.dataRefs },
  kind: p.kind,
  status: p.status,
  criticVerdict: p.criticVerdict,
  criticReason: p.criticReason,
  rejectReason: p.rejectReason,
  media: (extra.media ?? []).map((m) => toMedia(m)),
  publish: (extra.publish ?? []).map(toPublishResult),
  approvedAt: p.approvedAt?.toISOString() ?? null,
  suggestedRefreshMediaId: p.suggestedRefreshMediaId,
  suggestedSourceMediaIds: p.suggestedSources?.map((x) => x.mediaId) ?? [],
  suggestedSources: p.suggestedSources ?? [],
  results: (extra.results ?? []).map(toPostSummary),
});

export const effectiveStatus = (p: Row<typeof plannedPosts>, today: string) =>
  p.kind === "content" && p.status === "approved" && p.date < today ? ("missed" as const) : p.status;

export const toCalendarItem = (p: Row<typeof plannedPosts>, today: string): CalendarItem => {
  const status = effectiveStatus(p, today);
  return {
    id: p.id,
    date: p.date,
    time: p.time,
    kind: p.kind === "content" ? (status === "missed" ? "missed" : "post") : p.kind,
    title: p.title,
    description: p.kind === "content" ? p.why || null : p.why || null,
    plannedPostId: p.kind === "key_moment" ? null : p.id,
    status: p.kind === "content" ? status : null,
  };
};

export const toPostSummary = (p: Row<typeof posts>): PostSummary => ({
  id: p.id,
  platform: p.platform,
  url: p.url,
  caption: p.caption,
  coverUrl: p.coverUrl,
  postedAt: p.postedAt.toISOString(),
  views: p.views,
  likes: p.likes,
  comments: p.comments,
  shares: p.shares,
  source: p.source,
  capturedAt: p.capturedAt.toISOString(),
});

export const toTrend = (t: Row<typeof trends>): Trend => ({
  id: t.id,
  platform: t.platform,
  kind: t.kind,
  name: t.name,
  growth: t.growth,
  url: t.url,
  source: t.source,
  capturedAt: t.capturedAt.toISOString(),
});

export const toSocialAccount = (s: Row<typeof socialAccounts>): SocialAccount => ({
  id: s.id,
  platform: s.platform,
  handle: s.handle,
  connection: s.connection,
  status: s.status,
  publishHandle: s.publishHandle,
});

export const toNotification = (n: Row<typeof notifications>): Notification => ({
  id: n.id,
  type: n.type,
  title: n.title,
  body: n.body,
  deepLink: n.deepLink,
  createdAt: n.dueAt.toISOString(),
  readAt: n.readAt?.toISOString() ?? null,
});

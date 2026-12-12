/**
 * Typed client for every /api/* endpoint (plan/08-api-brief-dennis.md).
 * Responses are parsed with the shared Zod contracts, so a shape drift shows
 * up as a clear error instead of a broken screen. Same-origin: cookies just work.
 *
 * Only import from "@bckstage/core/contracts" here: never server code.
 */
import {
  AccountsResponse,
  Analytics,
  AnswersResponse,
  ArchiveResponse,
  ReleasesResponse,
  CalendarResponse,
  ConnectUrlResponse,
  CreateTimelineResponse,
  DemoResponse,
  DevScenarioResponse,
  Home,
  InviteAcceptResponse,
  InviteInfo,
  InviteList,
  PublishRequestBody,
  PushPublicKey,
  InviteResponse,
  Job,
  JobAccepted,
  LabelArtistDetail,
  Me,
  Media,
  MediaList,
  NotificationList,
  NotificationSettings,
  Ok,
  LoginResponse,
  Show,
  ShowList,
  PlannedPost,
  Profile,
  Roster,
  Timeline,
  type CreateTimelineRequest,
  type DecisionRequest,
  type DemoPersona,
  type DevScenario,
  type EditRequest,
  type MediaKind,
  type OnboardingAnswers,
  type PlannedPostPatch,
  type ProfilePatch,
  type PublishPlatform,
  type RefreshRequest,
} from "@bckstage/core/contracts";
import { z } from "zod";

/** Error from the API: `message` is safe to show to the artist. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | undefined>;

async function request<S extends z.ZodType>(
  schema: S,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  opts: { body?: unknown; query?: Query; form?: FormData } = {},
): Promise<z.infer<S>> {
  const qs = opts.query
    ? "?" +
      new URLSearchParams(
        Object.entries(opts.query).filter((e): e is [string, string | number] => e[1] !== undefined).map(([k, v]) => [k, String(v)]),
      ).toString()
    : "";
  let res: Response;
  try {
    res = await fetch(`/api${path}${qs}`, {
      method,
      credentials: "same-origin",
      headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch {
    throw new ApiError(0, "network", "You're offline or the server can't be reached.");
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (json as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(res.status, err?.code ?? "http_error", err?.message ?? "Something went wrong. Try again.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    console.error(`[api-client] ${method} ${path} doesn't match the contract`, parsed.error.issues);
    throw new ApiError(500, "contract_mismatch", "Something went wrong. Try again.");
  }
  return parsed.data;
}

const get = <S extends z.ZodType>(schema: S, path: string, query?: Query) => request(schema, "GET", path, { query });
const post = <S extends z.ZodType>(schema: S, path: string, body?: unknown) => request(schema, "POST", path, { body: body ?? {} });
const patch = <S extends z.ZodType>(schema: S, path: string, body: unknown) => request(schema, "PATCH", path, { body });

export const api = {
  // Demo, session, dev
  login: (body: { email: string; password: string }) => post(LoginResponse, "/login", body),
  /** Ends the Better Auth session (clears the cookie). */
  logout: () => request(z.unknown(), "POST", "/auth/sign-out", { body: {} }),
  demo: (persona: DemoPersona) => post(DemoResponse, `/demo/${persona}`),
  me: () => get(Me, "/me"),
  devScenario: (id: DevScenario) => post(DevScenarioResponse, `/dev/scenario/${id}`),
  job: (id: string) => get(Job, `/jobs/${id}`),

  // Onboarding and profile
  connectUrl: (platform: PublishPlatform) => get(ConnectUrlResponse, "/onboarding/connect-url", { platform }),
  saveAccounts: (body: { accounts: { platform: string; handle: string | null; connection: "provider" | "manual" }[]; spotifyArtistUrl?: string | null }) =>
    post(AccountsResponse, "/onboarding/accounts", body),
  analyze: () => post(JobAccepted, "/onboarding/analyze"),
  /** `jobId` once the API returns the finalize job it starts when a rider already exists (asked of Track B). */
  saveAnswers: (body: OnboardingAnswers) => post(AnswersResponse, "/onboarding/answers", body),
  profile: () => get(Profile, "/artist/profile"),
  patchProfile: (body: ProfilePatch) => patch(Profile, "/artist/profile", body),

  // Home and calendar
  home: () => get(Home, "/home"),
  calendar: (from: string, to: string) => get(CalendarResponse, "/calendar", { from, to }),
  reschedule: (id: string, date: string) => post(PlannedPost, `/planned-posts/${id}/reschedule`, { date }),

  // Planner
  createTimeline: (body: CreateTimelineRequest) => post(CreateTimelineResponse, "/timelines", body),
  timeline: (id: string) => get(Timeline, `/timelines/${id}`),
  answerTimeline: (id: string, answers: { questionId: string; answer: string }[]) => post(JobAccepted, `/timelines/${id}/answers`, { answers }),
  acceptAll: (id: string) => post(Timeline, `/timelines/${id}/accept-all`),
  decide: (id: string, body: DecisionRequest) => post(PlannedPost, `/planned-posts/${id}/decision`, body),

  // Daily
  plannedPost: (id: string) => get(PlannedPost, `/planned-posts/${id}`),
  patchPlannedPost: (id: string, body: PlannedPostPatch) => patch(PlannedPost, `/planned-posts/${id}`, body),
  caption: (id: string) => post(JobAccepted, `/planned-posts/${id}/caption`),
  /** TikTok needs the artist's explicit consent checkbox: pass `{ tiktok: { contentPreviewConfirmed, expressConsentGiven } }`. */
  publish: (id: string, body: PublishRequestBody = {}) => post(JobAccepted, `/planned-posts/${id}/publish`, body),
  upload: (file: File, plannedPostId?: string) => {
    const form = new FormData();
    if (plannedPostId) form.append("plannedPostId", plannedPostId);
    form.append("file", file);
    return request(Media, "POST", "/media", { form });
  },
  /** Use directly in <video src> / <img src>. */
  mediaUrl: (id: string) => `/api/media/${id}/file`,

  // Tools
  shorts: (mediaId: string) => post(JobAccepted, "/tools/shorts", { mediaId }),
  edit: (body: EditRequest) => post(JobAccepted, "/tools/edit", body),
  cover: (releaseId: string, mood: string[]) => post(JobAccepted, "/tools/cover", { releaseId, mood }),
  media: (kind?: MediaKind) => get(MediaList, "/media", { kind }),
  releases: () => get(ReleasesResponse, "/releases"),

  // Content refresh (archive → new clips)
  archive: () => get(ArchiveResponse, "/archive"),
  importArchive: () => post(JobAccepted, "/archive/import"),
  /** A live clip for the archive: same upload route, `kind=archive`. */
  uploadArchive: (file: File, title?: string) => {
    const form = new FormData();
    form.append("kind", "archive");
    if (title) form.append("title", title);
    form.append("file", file);
    return request(Media, "POST", "/media", { form });
  },
  refresh: (body: RefreshRequest) => post(JobAccepted, "/refresh", body),

  // Analytics
  analytics: () => get(Analytics, "/analytics"),

  // Notifications
  notifications: () => get(NotificationList, "/notifications"),
  markRead: (id: string) => post(Ok, `/notifications/${id}/read`),
  notificationSettings: () => get(NotificationSettings, "/notifications/settings"),
  patchNotificationSettings: (body: Partial<NotificationSettings>) => patch(NotificationSettings, "/notifications/settings", body),
  pushSubscribe: (sub: { endpoint: string; keys: { p256dh: string; auth: string } }) => post(Ok, "/push/subscribe", sub),

  // Label (admin)
  roster: () => get(Roster, "/label/roster"),
  labelArtist: (id: string) => get(LabelArtistDetail, `/label/artists/${id}`),
  invite: (email?: string) => post(InviteResponse, "/label/invites", email ? { email } : {}),
  invites: () => get(InviteList, "/label/invites"),
  inviteInfo: (id: string) => get(InviteInfo, `/invites/${id}`),
  acceptInvite: (id: string) => post(InviteAcceptResponse, `/invites/${id}/accept`),
  syncAccounts: () => post(AccountsResponse, "/onboarding/sync-accounts"),
  pushPublicKey: () => get(PushPublicKey, "/push/public-key"),
  shows: () => get(ShowList, "/shows"),
  addShow: (body: { date: string; city: string; venue?: string | null; ticketUrl?: string | null }) => post(Show, "/shows", body),
  deleteShow: (id: string) => request(Ok, "DELETE", `/shows/${id}`, {}),
};

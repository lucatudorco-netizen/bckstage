import {
  EditSuggestion,
  type EditSuggestRequest,
  SongsResponse,
  AccountsResponse,
  Analytics,
  AnswersResponse,
  ArchiveResponse,
  ReleasesResponse,
  CalendarResponse,
  ConnectUrlResponse,
  CreateTimelineResponse,
  DemoResponse,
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
  type EditRequest,
  type MediaKind,
  type OnboardingAnswers,
  type PlannedPostPatch,
  type ProfilePatch,
  type PublishPlatform,
  type RefreshRequest,
} from "@bckstage/core/contracts";
import { z } from "zod";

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
  login: (body: { email: string; password: string }) => post(LoginResponse, "/login", body),
  logout: () => request(z.unknown(), "POST", "/auth/sign-out", { body: {} }),
  jury: () => post(DemoResponse, "/jury"),
  me: () => get(Me, "/me"),
  job: (id: string) => get(Job, `/jobs/${id}`),

  connectUrl: (platform: PublishPlatform) => get(ConnectUrlResponse, "/onboarding/connect-url", { platform }),
  saveAccounts: (body: { accounts: { platform: string; handle: string | null; connection: "provider" | "manual" }[]; spotifyArtistUrl?: string | null }) =>
    post(AccountsResponse, "/onboarding/accounts", body),
  analyze: () => post(JobAccepted, "/onboarding/analyze"),
  saveAnswers: (body: OnboardingAnswers) => post(AnswersResponse, "/onboarding/answers", body),
  profile: () => get(Profile, "/artist/profile"),
  patchProfile: (body: ProfilePatch) => patch(Profile, "/artist/profile", body),

  home: () => get(Home, "/home"),
  calendar: (from: string, to: string) => get(CalendarResponse, "/calendar", { from, to }),
  reschedule: (id: string, date: string) => post(PlannedPost, `/planned-posts/${id}/reschedule`, { date }),

  createTimeline: (body: CreateTimelineRequest) => post(CreateTimelineResponse, "/timelines", body),
  timeline: (id: string) => get(Timeline, `/timelines/${id}`),
  answerTimeline: (id: string, answers: { questionId: string; answer: string }[]) => post(JobAccepted, `/timelines/${id}/answers`, { answers }),
  acceptAll: (id: string) => post(Timeline, `/timelines/${id}/accept-all`),
  decide: (id: string, body: DecisionRequest) => post(PlannedPost, `/planned-posts/${id}/decision`, body),

  plannedPost: (id: string) => get(PlannedPost, `/planned-posts/${id}`),
  patchPlannedPost: (id: string, body: PlannedPostPatch) => patch(PlannedPost, `/planned-posts/${id}`, body),
  caption: (id: string) => post(JobAccepted, `/planned-posts/${id}/caption`),
  publish: (id: string, body: PublishRequestBody = {}) => post(JobAccepted, `/planned-posts/${id}/publish`, body),
  upload: (file: File, plannedPostId?: string) => {
    const form = new FormData();
    if (plannedPostId) form.append("plannedPostId", plannedPostId);
    form.append("file", file);
    return request(Media, "POST", "/media", { form });
  },
  mediaUrl: (id: string) => `/api/media/${id}/file`,

  shorts: (mediaId: string) => post(JobAccepted, "/tools/shorts", { mediaId }),
  edit: (body: EditRequest) => post(JobAccepted, "/tools/edit", body),
  cover: (releaseId: string, mood: string[]) => post(JobAccepted, "/tools/cover", { releaseId, mood }),
  media: (kind?: MediaKind) => get(MediaList, "/media", { kind }),
  releases: () => get(ReleasesResponse, "/releases"),

  archive: () => get(ArchiveResponse, "/archive"),
  importArchive: () => post(JobAccepted, "/archive/import"),
  uploadArchive: (file: File, title?: string) => {
    const form = new FormData();
    form.append("kind", "archive");
    if (title) form.append("title", title);
    form.append("file", file);
    return request(Media, "POST", "/media", { form });
  },
  refresh: (body: RefreshRequest) => post(JobAccepted, "/refresh", body),
  songs: () => get(SongsResponse, "/songs"),
  makeClip: (plannedPostId: string) => post(JobAccepted, `/planned-posts/${plannedPostId}/make-clip`),
  suggestEdit: (body: EditSuggestRequest) => post(EditSuggestion, "/tools/edit/suggest", body),

  analytics: () => get(Analytics, "/analytics"),

  notifications: () => get(NotificationList, "/notifications"),
  markRead: (id: string) => post(Ok, `/notifications/${id}/read`),
  notificationSettings: () => get(NotificationSettings, "/notifications/settings"),
  patchNotificationSettings: (body: Partial<NotificationSettings>) => patch(NotificationSettings, "/notifications/settings", body),
  pushSubscribe: (sub: { endpoint: string; keys: { p256dh: string; auth: string } }) => post(Ok, "/push/subscribe", sub),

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

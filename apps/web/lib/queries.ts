"use client";

/**
 * TanStack Query hooks, one per resource. Screens use these, never fetch().
 * Mutations invalidate what they change, so screens refresh on their own.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateTimelineRequest, DecisionRequest, MediaKind, NotificationSettings, PlannedPostPatch, ProfilePatch } from "@bckstage/core/contracts";
import { api } from "./api-client";

export const keys = {
  me: ["me"] as const,
  home: ["home"] as const,
  calendar: (from: string, to: string) => ["calendar", from, to] as const,
  profile: ["profile"] as const,
  timeline: (id: string) => ["timeline", id] as const,
  plannedPost: (id: string) => ["planned-post", id] as const,
  media: (kind?: MediaKind) => ["media", kind ?? "all"] as const,
  analytics: ["analytics"] as const,
  notifications: ["notifications"] as const,
  notificationSettings: ["notification-settings"] as const,
  roster: ["roster"] as const,
  labelArtist: (id: string) => ["label-artist", id] as const,
  invites: ["invites"] as const,
  job: (id: string) => ["job", id] as const,
};

// ---------- Reads
export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.me });
export const useHome = () => useQuery({ queryKey: keys.home, queryFn: api.home });
export const useCalendar = (from: string, to: string) => useQuery({ queryKey: keys.calendar(from, to), queryFn: () => api.calendar(from, to) });
export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: api.profile });
export const useTimeline = (id: string) => useQuery({ queryKey: keys.timeline(id), queryFn: () => api.timeline(id) });
export const usePlannedPost = (id: string) => useQuery({ queryKey: keys.plannedPost(id), queryFn: () => api.plannedPost(id) });
export const useMedia = (kind?: MediaKind) => useQuery({ queryKey: keys.media(kind), queryFn: () => api.media(kind) });
export const useAnalytics = () => useQuery({ queryKey: keys.analytics, queryFn: api.analytics });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: api.notifications });
export const useNotificationSettings = () => useQuery({ queryKey: keys.notificationSettings, queryFn: api.notificationSettings });
export const useRoster = () => useQuery({ queryKey: keys.roster, queryFn: api.roster });
export const useLabelArtist = (id: string) => useQuery({ queryKey: keys.labelArtist(id), queryFn: () => api.labelArtist(id) });
export const useInvites = () => useQuery({ queryKey: keys.invites, queryFn: api.invites });

/** Polls a long job every 1.5 s until it is done, failed or waiting for the artist. */
export const useJob = (id: string | null | undefined) =>
  useQuery({
    queryKey: keys.job(id ?? "none"),
    queryFn: () => api.job(id!),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data && ["done", "failed", "needs_input"].includes(q.state.data.status) ? false : 1500),
  });

// ---------- Writes
function useInvalidate() {
  const qc = useQueryClient();
  return (...queryKeys: readonly (readonly unknown[])[]) => Promise.all(queryKeys.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

export function useDemoLogin() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.demo, onSuccess: () => qc.clear() });
}

export function usePatchProfile() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (body: ProfilePatch) => api.patchProfile(body), onSuccess: () => invalidate(keys.profile) });
}

export function useCreateTimeline() {
  return useMutation({ mutationFn: (body: CreateTimelineRequest) => api.createTimeline(body) });
}

export function useAnswerTimeline(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (answers: { questionId: string; answer: string }[]) => api.answerTimeline(id, answers),
    onSuccess: () => invalidate(keys.timeline(id)),
  });
}

export function useAcceptAll(id: string) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: () => api.acceptAll(id), onSuccess: () => invalidate(keys.timeline(id), keys.home, ["calendar"]) });
}

export function useDecision(timelineId?: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...body }: DecisionRequest & { id: string }) => api.decide(id, body),
    onSuccess: (post) => invalidate(keys.plannedPost(post.id), ...(timelineId ? [keys.timeline(timelineId)] : []), keys.profile),
  });
}

export function useReschedule() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) => api.reschedule(id, date),
    onSuccess: (post) => invalidate(keys.plannedPost(post.id), keys.home, ["calendar"]),
  });
}

export function usePatchPlannedPost(id: string) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (body: PlannedPostPatch) => api.patchPlannedPost(id, body), onSuccess: () => invalidate(keys.plannedPost(id), keys.home) });
}

export function useUpload(plannedPostId?: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (file: File) => api.upload(file, plannedPostId),
    onSuccess: () => invalidate(["media"], ...(plannedPostId ? [keys.plannedPost(plannedPostId), keys.home] : [])),
  });
}

export const useCaption = (id: string) => useMutation({ mutationFn: () => api.caption(id) });
export const usePublish = (id: string) => useMutation({ mutationFn: () => api.publish(id) });
export const useShorts = () => useMutation({ mutationFn: (mediaId: string) => api.shorts(mediaId) });
export const useEdit = () => useMutation({ mutationFn: api.edit });
export const useCover = () => useMutation({ mutationFn: ({ releaseId, mood }: { releaseId: string; mood: string[] }) => api.cover(releaseId, mood) });

export function useMarkRead() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (id: string) => api.markRead(id), onSuccess: () => invalidate(keys.notifications) });
}

export function usePatchNotificationSettings() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: Partial<NotificationSettings>) => api.patchNotificationSettings(body),
    onSuccess: () => invalidate(keys.notificationSettings),
  });
}

export function useInvite() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (email?: string) => api.invite(email), onSuccess: () => invalidate(keys.invites) });
}
